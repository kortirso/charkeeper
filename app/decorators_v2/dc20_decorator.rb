# frozen_string_literal: true

class Dc20Decorator < ApplicationDecoratorV2
  include Dc20::TalentCalculations

  DAMAGE_GROUPS = {
    'physical' => %w[bludge pierce slash],
    'elemental' => %w[fire cold lightning poison corrosion],
    'mystical' => %w[psychic radiant umbral]
  }.freeze
  BASE_MODIFIERS = %w[mig agi int cha].freeze

  def call(character:, simple: false, version: nil)
    @character = character
    @version = version
    @result = character.data.attributes
    @bonuses = {}
    @wild_bonuses = {}
    @set_bonuses = {}
    @hard_set_bonuses = {}

    generate_basis_abilities
    return self if simple

    calculate_primary_modifiers
    calculate_primary_abilities

    @result = Dc20::ClassDecorator.new.call(result: @result)

    calculate_wild_form
    initialize_defenses
    calculate_modifiers
    apply_modifiers
    calculate_secondary_abilities
    @result['resources'] = find_resources

    self
  end

  def attribute_limit
    3 + (level / 5) + attribute_limit_bonus
  end

  def next_prestige
    return unless level.between?(10, 19) && modified_abilities

    might = modified_abilities.fetch('mig')
    hp = Dc20Context::Prestige.health(level + 1, might) - Dc20Context::Prestige.health(level, might)
    Dc20Context::Prestige.gains(level + 1).merge(health: hp)
  end

  def ancestry_limit
    Dc20Context::AncestrySelection.limit(self)
  end

  def wild_form_limits
    {
      'mana' => (mana_spend_limit || combat_mastery) + wild_mana_bonus.to_i,
      'extra_traits' => wild_discount_bonus.to_i + (Dc20::WildForm.perfected?(@character.data) ? 1 : 0)
    }
  end

  private

  def find_resources
    @character.resources.joins(:custom_resource)
      .hashable_pluck(
        :id, :value, 'custom_resources.name', 'custom_resources.max_value', 'custom_resources.id', 'custom_resources.kind'
      )
  end

  def generate_basis_abilities
    @result['name'] = @character.name
    @result['save_points'] = abilities.fetch('cha') + 2 - save_bonuses.values.sum
    @result['combat_mastery'] = (level / 2.0).round
  end

  def calculate_primary_modifiers # rubocop: disable Metrics/AbcSize, Metrics/MethodLength, Metrics/CyclomaticComplexity, Metrics/PerceivedComplexity
    modifiers.each do |modifier|
      modifier.each do |key, value|
        next if BASE_MODIFIERS.exclude?(key)
        next if value['type'] != 'add'

        formula_result = formula.call(formula: value['value'], variables: base_formula_variables)
        next unless formula_result

        @bonuses[key] ||= 0
        @bonuses[key] += formula_result
      end
    end
    return unless wild_form

    wild_modifiers.each do |modifier|
      modifier.each do |key, value|
        next if BASE_MODIFIERS.exclude?(key)
        next if value['type'] != 'add'

        formula_result = formula.call(formula: value['value'], variables: base_formula_variables)
        next unless formula_result

        @wild_bonuses[key] ||= 0
        @wild_bonuses[key] += formula_result
      end
    end
  end

  def calculate_primary_abilities # rubocop: disable Metrics/AbcSize, Metrics/MethodLength
    @result['modified_abilities'] = find_modified_abilities
    @result['mana_spend_limit'] = combat_mastery
    @result['stamina_spend_limit'] = combat_mastery
    @result['death_save_bonus'] = 0
    @result['condition_immunities'] = []
    @result['save_dc'] = 10 + modified_abilities['prime'] + combat_mastery
    @result['starting_movement'] = 2 + modified_abilities['agi']
    @result['tier'] = 1 + (level / 5)
    @result['jump'] = [modified_abilities['agi'], 1].max
    @result['breath'] = [modified_abilities['mig'], 1].max
    @result['melee_damage'] = 0
    @result['attack'] = modified_abilities['prime'] + combat_mastery
    @result['spell_attack'] = modified_abilities['prime'] + combat_mastery
    @result['spell_check'] = modified_abilities['prime'] + combat_mastery
    @result['martial_check'] = modified_abilities['prime'] + combat_mastery
    @result['attribute_saves'] = BASE_MODIFIERS.index_with do |key|
      modified_abilities.fetch(key) + combat_mastery + save_bonuses.fetch(key, 0)
    end
    @result['pd_base'] = find_pd_base
    @result['ad_base'] = find_ad_base
    @result['visions'] = { 'dark' => 0, 'blind' => 0, 'true' => 0, 'tremor' => 0 }
    @result['size'] = wild_form && current_wild_form.data.small ? 'small' : 'medium'
    @result['max_grit_points'] = 0
    @result['damages'] = []
  end

  def training
    types = combat_expertise.map { |type| %w[light_shield heavy_shield].include?(type) ? 'shield' : type }
    types |= Dc20Context::ClassTable::MARTIAL_TRAINING if paths['martial'].positive?
    types << 'focuses' if paths['spellcaster'].positive?
    types.uniq
  end

  def calculate_wild_form
    return unless wild_form

    @result['max_mana_points'] = 0
    @result['max_stamina_points'] = 0
    form_health = current_wild_form.data.health.dup
    @result['max_health'] = form_health.fetch('max', 3)
    @result['speeds'] = { 'ground' => 5 }
    form_health['true_form_current'] = health['current'] if Dc20::WildForm.perfected?(@character.data)
    @result['health'] = form_health
  end

  def initialize_defenses
    @result['health'] = health.merge(
      'death_threshold' => -modified_abilities['prime'] - combat_mastery,
      'death_ap_loss' => 3, 'healing_penalty' => conditions_v2['doomed'].to_i
    )
    @result['save_advantages'] = BASE_MODIFIERS.index_with(0)
  end

  def calculate_modifiers # rubocop: disable Metrics/AbcSize, Metrics/PerceivedComplexity, Metrics/CyclomaticComplexity, Metrics/MethodLength
    # rubocop: disable-next Metrics/BlockLength
    (modifiers + (wild_form ? wild_modifiers : [])).each do |modifier|
      modifier.each do |key, value|
        next if BASE_MODIFIERS.include?(key)

        formula_result = formula.call(formula: value['value'], variables: formula_variables)
        if value['type'] == 'set'
          if key.include?('.')
            primary, secondary = key.split('.')
            @set_bonuses[primary] ||= {}
            @set_bonuses[primary][secondary] = formula_result || value['value']
          else
            @set_bonuses[key] = formula_result || value['value']
          end
        elsif value['type'] == 'hard_set'
          if key.include?('.')
            primary, secondary = key.split('.')
            @hard_set_bonuses[primary] ||= {}
            @hard_set_bonuses[primary][secondary] = formula_result || value['value']
          else
            @hard_set_bonuses[key] = formula_result || value['value']
          end
        elsif value['type'] == 'add' && formula_result
          if key.include?('.')
            primary, secondary = key.split('.')
            @bonuses[primary] ||= {}
            @bonuses[primary][secondary] ||= 0
            @bonuses[primary][secondary] += formula_result
          else
            @bonuses[key] ||= 0
            @bonuses[key] += formula_result
          end
        elsif value['type'] == 'concat'
          values = value['value']
          @result[key] = Array(@result[key]) | (values.first.is_a?(Array) ? values : [values])
        elsif value['type'] == 'flat_concat'
          @result[key] = Array(@result[key]) | Array(value['value']).flatten
        end
      end
    end
  end

  def apply_modifiers
    @result =
      @result
        .deep_merge(@set_bonuses) { |_key, _oldval, newval| newval }
        .deep_merge(@bonuses.except(*BASE_MODIFIERS)) { |_key, oldval, newval| oldval.nil? ? nil : (newval + oldval) }
        .deep_merge(@hard_set_bonuses) { |_key, _oldval, newval| newval }
  end

  def calculate_secondary_abilities # rubocop: disable Metrics/AbcSize, Metrics/MethodLength
    @result['grit_points'] = grit_points.merge('max' => max_grit_points)
    @result['rest_points'] = rest_points.merge('max' => max_health)
    @result['stamina_points'] = stamina_points.merge('max' => max_stamina_points)
    @result['mana_points'] = mana_points.merge('max' => max_mana_points + (paths['spellcaster'] * 3))
    apply_spell_talents
    @result['spells'] = spells + paths['spellcaster']
    @result['spells'] += 1 if paths['spellcaster'].positive? && Dc20Context::ClassTable::MARTIAL_CLASSES.include?(main_class)
    @result['health'] = health.merge(
      'max' => max_health,
      'bloodied' => (threshold_health / 2.0).ceil,
      'well_bloodied' => (threshold_health / 4.0).ceil
    )
    apply_ancestry_effects
    @result['combat_expertise'] = training
    @result['untrained_equipment'] = calc_untrained_equipment
    @result['equipment_penalty'] = untrained_equipment.excluding('focuses').size
    @result['focus_properties'] = focus_properties_in_use
    @result['skills'] = generate_skills_payload
    @result['trades'] = generate_trades_payload
    @result['damages'] = calc_resistances
    @result['attacks'] = calc_attacks.each do |item|
      item[:advantage] = attack_advantage.to_i - equipment_penalty
      add_hit_damage(item)
    end
    @result['features'] = apply_features
    @result['cantrips'] = 0
    @result['precision_defense'] = { default: pd_base, heavy: pd_base + 5, brutal: pd_base + 10 }
    @result['area_defense'] = { default: ad_base, heavy: ad_base + 5, brutal: ad_base + 10 }
    @result['speeds'] = movement_speeds
    @result['wild_form_available'] = available_features_slugs.include?('wild_form')
    @result['wild_forms'] = find_wild_forms
  end

  def apply_spell_talents
    picks = talent_picks('spell_scholar')
    sources = picks & ::Dc20::Character.config.fetch('spell_lists').keys
    schools = picks - sources
    schools |= talent_picks('expanded_spell_school')
    return if picks.empty? && schools.empty? && !extra_spell_tags

    @result['spell_list'] |= sources
    merge_spell_filter(sources, schools)
  end

  def merge_spell_filter(sources, schools)
    filter = spell_filter.dup
    filter['extra_sources'] = sources
    filter['bonus_schools'] = Array(filter['bonus_schools']) | schools
    filter['tags'] = Array(filter['tags']) | Array(extra_spell_tags)
    @result['spell_filter'] = filter
  end

  def apply_ancestry_effects
    apply_bloodied_effects(health['current'])
    return unless size_increase

    sizes = ::Dc20::Character.config.fetch('sizes').keys
    @result['size'] = sizes.fetch(sizes.index(size) + size_increase, sizes.last)
  end

  def apply_bloodied_effects(current)
    if current <= health['bloodied'] && bloodied_save_advantage
      BASE_MODIFIERS.each { |key| save_advantages[key] += bloodied_save_advantage }
    end
    return if current > health['well_bloodied']

    Array(well_bloodied_resistances).each { |type| damages << [type, 'resist'] }
    @result['attack_advantage'] = well_bloodied_attack_advantage
  end

  def movement_speeds
    result = speeds.compact.transform_values do |value|
      base = value.zero? ? speeds.fetch('ground') : value
      [base + speed_modifier.to_i, 0].max
    end
    apply_double_speeds(result)
    Array(half_speeds).each { |mode| result[mode] ||= (result.fetch('ground') / 2.0).ceil }
    result
  end

  def apply_double_speeds(result)
    Array(double_speeds).each { |mode| result[mode] = [result[mode].to_i, 2 * result.fetch('ground')].max }
  end

  def threshold_health
    max_health + conditions_v2['doomed'].to_i
  end

  def calc_untrained_equipment
    return [] if wild_form

    active_items.filter_map do |item|
      type =
        case item[:items_kind]
        when 'armor' then item.dig(:items_info, 'type')
        when 'shield' then 'shield'
        when 'focus' then 'focuses'
        end
      type if combat_expertise.exclude?(type)
    end.uniq
  end

  def focus_properties_in_use
    return [] if wild_form || combat_expertise.exclude?('focuses')

    active_items.filter_map { |item| item.dig(:items_info, 'features') if item[:items_kind] == 'focus' }.flatten
  end

  def add_hit_damage(item)
    impact = item[:tags].key?('Impact') ? 1 : 0
    item[:heavy_damage] = item[:damage].to_i + tier + impact
    item[:brutal_damage] = item[:heavy_damage] + tier + brutal_or_critical_damage.to_i
    add_critical_damage(item, item[:natural_weapon] ? impact : 0)
  end

  def add_critical_damage(item, impact)
    shared = impact + brutal_or_critical_damage.to_i
    item[:critical_bonus] = tier + shared
    item[:critical_on_brutal] = tier if shared.positive?
  end

  def calc_attacks
    return [natural_weapon_attack].compact if wild_form

    weapons = character_weapons
    dual = weapons.sum { |item| wielded_count(item) } >= 2 || natural_dual_wield?
    [unarmed_attack, shield_attack, class_attacks].flatten.compact + weapons.map { |item| calculate_attack(item, dual) }
  end

  def natural_dual_wield?
    !wild_form && available_features_slugs.intersect?(%w[monk_training multi_attack])
  end

  def find_modified_abilities
    values = abilities.merge(@bonuses.slice(*BASE_MODIFIERS)) do |_key, oldval, newval|
      oldval + newval
    end
    values['prime'] = values.values.max
    return values unless wild_form

    values.merge(@wild_bonuses.slice(*BASE_MODIFIERS)) do |_key, oldval, newval|
      oldval + newval
    end
  end

  def find_wild_forms
    return [] unless wild_form_available

    ::Dc20::WildForm.where(parent_id: @character.id).pluck(:id, :name).to_h
  end

  def generate_skills_payload
    ::Dc20::Character.skills.map { |slug, values| skill_payload(slug, values) }
  end

  def skill_payload(slug, values)
    rank = skill_levels[slug].to_i
    bonus = temporary_skill_ranks(slug, rank)
    ability = values['ability']
    {
      slug: slug,
      name: translate(values['name']),
      ability: ability,
      modifier: proficiency_modifier(ability, rank + bonus),
      level: rank,
      temporary_rank: bonus,
      advantage: skill_advantages&.fetch(slug, 0).to_i - equipment_penalty,
      class_expertise: available_features_slugs.include?('roguish_finesse'),
      expertise: skill_expertise.include?(slug)
    }
  end

  def proficiency_modifier(ability, rank)
    modified_abilities[ability] + (rank * 2) - conditions_v2['exhaustion'].to_i
  end

  def temporary_skill_ranks(slug, rank)
    form = current_wild_form.data if wild_form
    bonus = form ? form.skill_choices.count(slug) : 0
    bonus += 1 if slug == selected_features['meditation'] && available_features_slugs.include?('meditation')
    return 0 if bonus.zero?

    bonus.clamp(0, [skill_limit(slug, form) - rank, 0].max)
  end

  def skill_limit(slug, form)
    expertise = skill_expertise.include?(slug) || available_features_slugs.include?('roguish_finesse')
    [tier + (expertise || form&.skill_limit_bonus?(slug) ? 1 : 0), 5].min
  end

  def generate_trades_payload
    Config.data('dc20', 'trades').map { |slug, values| trade_payload(slug, values['name'], 'int') } +
      trade_knowledge.map { |item| trade_payload(item[0], item[0], item[1]) }
  end

  def trade_payload(slug, name, ability)
    level = trade_levels[slug].to_i
    {
      slug: slug,
      name: name.is_a?(String) ? name : translate(name),
      ability: ability,
      modifier: proficiency_modifier(ability, level),
      level: level,
      advantage: (Array(trade_advantage_names).include?(slug.strip.downcase) ? 1 : 0) - equipment_penalty,
      class_expertise: knowledge_trade?(slug),
      expertise: trade_expertise.include?(slug)
    }
  end

  def knowledge_trade?(slug)
    return true if Array(trade_expertise_names).include?(slug.strip.downcase)

    available_features_slugs.include?('knowledge_domain') &&
      (Config.data('dc20', 'trades').key?(slug) || %w[engineering инженерия ingeniería].include?(slug.downcase))
  end

  def find_pd_base
    return 8 + combat_mastery + modified_abilities['prime'] if wild_form

    8 + combat_mastery + modified_abilities['agi'] + modified_abilities['int']
  end

  def find_ad_base
    return 8 + combat_mastery + modified_abilities['prime'] if wild_form

    8 + combat_mastery + modified_abilities['mig'] + modified_abilities['cha']
  end

  def unarmed_attack
    {
      name: translate({ en: 'Unarmed', ru: 'Безоружная' }),
      attack_bonus: attack,
      damage: melee_damage + unarmed_damage.to_i,
      damage_types: ['b'],
      features: [],
      features_text: [],
      notes: [],
      ready_to_use: true,
      tags: { 'b' => I18n.t('tags.dc20.weapon.title.b'), 'Fist' => I18n.t('tags.dc20.weapon.title.Fist') }
    }
  end

  def shield_attack
    return if equiped_shield_info.nil?
    return if combat_expertise.exclude?('shield')

    tags =
      Array(equiped_shield_info['features'])
        .index_with { |type| I18n.t("tags.dc20.weapon.title.#{type}") }
        .merge({ 'b' => I18n.t('tags.dc20.weapon.title.b') })

    {
      name: translate({ en: 'Shield attack', ru: 'Удар щитом' }),
      distance: tags.key?('Toss') ? '5/10' : nil,
      attack_bonus: attack,
      damage: 1,
      damage_types: ['b'],
      features: [],
      features_text: [],
      notes: [],
      ready_to_use: true,
      tags: tags
    }
  end

  def calculate_attack(item, dual)
    wielded = wielded_count(item).positive?
    info = item.fetch(:items_info)
    {
      name: item[:name] || translate(item[:items_name]),
      attack_bonus: attack,
      distance: info['distance'],
      damage: info['damage'].to_i + (info['range'] == 'melee' ? melee_damage : 0),
      damage_types: info['damage_types'],
      features: [],
      dual_wield: wielded && dual,
      features_text: [],
      notes: item[:notes] || [],
      ready_to_use: wielded,
      weapon_untrained: combat_expertise.exclude?('weapon'),
      tags: weapon_tags(info),
      modifiers: weapon_modifiers(item)
    }
  end

  def weapon_modifiers(item)
    transform_modifiers(item[:items_modifiers]).merge(transform_modifiers(item[:modifiers]))
  end

  def weapon_tags(info)
    keys = Array(info['damage_types']) + Array(info['features'])
    keys += Array(info['styles']) if combat_expertise.include?('weapon')
    keys = keys.map { |key| key == 'Concealable' ? 'Quick Draw' : key }
    keys.tally.to_h do |key, count|
      label = I18n.t("tags.dc20.weapon.title.#{key}")
      [key, count > 1 ? "#{label} ×#{count}" : label]
    end
  end

  def character_weapons
    @character
      .items
      .joins(:item)
      .where(items: { kind: 'weapon' })
      .hashable_pluck(
        'items.slug', 'items.name', 'items.kind', 'items.info', :notes, :states, :name, 'items.modifiers', :modifiers
      )
  end

  def equiped_armor_info
    active_items.find { |item| item[:items_kind] == 'armor' }
  end

  def equiped_shield_info
    @equiped_shield_info ||= active_items.find { |item| item[:items_kind] == 'shield' }&.dig(:items_info)
  end

  def modifiers
    @modifiers ||=
      if wild_form
        character_modifiers + druid_feature_modifiers + condition_modifiers
      else
        effects = character_modifiers + feature_modifiers + condition_modifiers
        effects + equipment_modifiers(effects)
      end
  end

  def wild_modifiers
    @wild_modifiers ||= available_features.flat_map do |link|
      next [] if link.character_id != wild_form || link.feat.slug == 'healthy'

      values = enabled_modifiers(link)
      next [] if values.blank?

      count = current_wild_form.data.ancestry_features.fetch(link.feat.slug, 1)
      Array.new(count, values)
    end
  end

  def equipment_modifiers(effects)
    trained = training.include?('focuses') || effects.any? do |effect|
      Array(effect.dig('combat_expertise', 'value')).include?('focuses')
    end
    items = trained ? active_items : active_items.reject { |item| item[:items_kind] == 'focus' }
    items.pluck(:items_modifiers).compact_blank + items.pluck(:modifiers).compact_blank
  end

  def wielded_count(item)
    item.dig(:states, 'hands').to_i
  end

  def equipped?(item)
    case item[:items_kind]
    when 'armor' then item.dig(:states, 'equipment').to_i.positive?
    when 'weapon', 'shield', 'focus' then wielded_count(item).positive?
    else true
    end
  end

  def active_items
    @active_items ||=
      @character
        .items
        .where("states->>'hands' != ? OR states->>'equipment' != ?", '0', '0')
        .joins(:item)
        .hashable_pluck('items.kind', 'items.info', 'items.modifiers', :modifiers, :states)
        .select { |item| equipped?(item) }
  end

  def character_modifiers
    @character.bonuses.where(enabled: true).pluck(:value).flatten
  end

  def feature_modifiers
    available_features.flat_map do |link|
      modifiers = enabled_modifiers(link)
      next [] if modifiers.blank?

      repeated_modifiers(link.feat, modifiers)
    end
  end

  def repeated_modifiers(feat, modifiers)
    return pact_modifiers(feat, modifiers) if feat.slug.to_s.start_with?('improved_pact_')
    return [modifiers] unless feat.origin == 'talent'

    picks = talent_choices.select { |entry| entry['talent_id'] == feat.id }
    Array.new(selected_talents.fetch(feat.id, 1)) do |index|
      values = Array(picks.dig(index, 'picks'))
      modifiers.select { |_, effect| matches_pick?(effect['requires_pick'], values) }
    end
  end

  def matches_pick?(key, values)
    !key || values.include?(key) || (key == 'improve' && values.any? { |value| value.start_with?('improve_') })
  end

  def pact_modifiers(feat, modifiers)
    boon = feat.conditions['selected_feature']
    free = main_class == 'warlock' && level >= 5 && selected_features['pact_boon'] == boon
    copies = improved_pacts.count(boon) + (free ? 1 : 0)
    Array.new([copies, 1].max, modifiers)
  end

  def enabled_modifiers(link)
    return if link.feat.continious && !link.active

    link.feat.modifiers&.select do |_, modifier|
      next false if modifier['requires_active'] && active_feature_keys.exclude?(modifier['requires_active'])

      !modifier['requires_value'] || feature_value(link) == modifier['requires_value']
    end
  end

  def active_feature_keys
    @active_feature_keys ||= available_features.select(&:active).flat_map do |link|
      [link.feat.slug, link.feat.info['activation_group']]
    end.compact
  end

  def druid_feature_modifiers
    druid_available_features.flat_map do |link|
      modifiers = enabled_modifiers(link)
      modifiers.present? ? repeated_modifiers(link.feat, modifiers) : []
    end
  end

  def druid_available_features
    @character.feats
      .includes(:feat)
      .order('feats.origin ASC, feats.created_at ASC')
      .where(feats: { origin_value: %w[druid phoenix rampant_growth] })
      .where(ready_to_use: [true, nil])
  end

  def condition_modifiers
    Config.data('dc20', 'conditions', version: '1.0.0')
      .slice(*conditions_v2.keys)
      .values.filter_map { |value| value['modifiers'] }
      .map do |value|
        value.transform_values do |item|
          item.merge('value' => formula.call(formula: item['value'], variables: conditions_v2))
        end
      end
  end

  def available_features
    @available_features ||=
      if wild_form
        relation = druid_available_features
        relation.or(current_wild_form.feats.includes(:feat).order('feats.origin ASC, feats.created_at ASC'))
      else
        @character.feats.includes(:feat).order('feats.origin ASC, feats.created_at ASC').where(ready_to_use: [true, nil])
      end
  end

  def available_features_slugs
    @available_features_slugs ||= available_features.pluck('feats.slug')
  end

  def current_wild_form
    @current_wild_form ||= ::Dc20::WildForm.find_by(id: wild_form, parent_id: @character.id) # rubocop: disable Rails/FindByOrAssignmentMemoization
  end

  def base_formula_variables
    @base_formula_variables ||=
      {
        level: level,
        combat_mastery: combat_mastery,
        no_armor: equiped_armor_info.nil?
      }
  end

  def formula_variables
    @formula_variables ||= base_formula_variables.merge(modified_abilities)
  end

  def final_formula_variables
    @final_formula_variables ||= formula_variables.merge({ max_stamina_points: max_stamina_points })
  end

  def class_resistances
    return [%w[fire resist]] if wild_form && available_features_slugs.include?('flames_of_rebirth')

    types = {
      'draconic_resistance' => 'draconic_origin', 'fiendish_resistance' => 'fiendborn_origin',
      'divine_damage_expansion_domain' => 'divine_damage'
    }.slice(*available_features_slugs).values.map { |key| selected_features[key] }
    types << selected_features['spell_warder'] if active_feature_keys.include?('spell_warder')
    types &= DAMAGE_GROUPS['elemental'] + DAMAGE_GROUPS['mystical']
    types.map { |type| [type, 'resist'] }
  end

  def calc_resistances
    effects = (resistances + damages + class_resistances).flat_map do |type, kind, value|
      DAMAGE_GROUPS.fetch(type, [type]).map { |slug| [slug, kind, value] }
    end
    effects.group_by(&:first).except('true').transform_values { |entries| damage_effect(entries) }
  end

  def damage_effect(entries)
    kinds = entries.filter_map { |_, kind, value| kind if value.to_i.zero? }.uniq
    return { immune: true } if kinds.include?('immune')

    # Legacy numeric reductions and increases apply before multipliers.
    flat = entries.sum { |_, kind, value| kind == 'vulner' ? -value.to_i : value.to_i }
    result = { abs: flat, multi: kinds.count('resist') - kinds.count('vulner') }
    result[:limited] = true if kinds.exclude?('resist') && kinds.include?('limited')
    result
  end

  def apply_features
    available_features.filter_map do |feature|
      next if feature.feat.kind == 'hidden' || feature.feat.origin == ::Dc20::Feat::SPELL_ORIGIN

      feature_payload(feature).merge(used_count: feature.used_count)
    end
  end

  def feature_payload(feature) # rubocop: disable Metrics/AbcSize, Metrics/MethodLength
    form_feature = feature.character_id == wild_form
    choice_level = feature.feat.choice_level(@character.data)
    feature_counts = form_feature ? current_wild_form.data.ancestry_features : ancestry_features
    limit = feature_limit(feature.feat)
    {
      id: feature.id,
      slug: feature.feat.slug || feature.id,
      kind: feature.feat.kind,
      title: translate(feature.feat.title),
      raw: translate(feature.feat.description),
      description: update_feature_description(feature),
      origin: feature.feat.origin,
      origin_value: feature.feat.origin_value,
      wild_form: form_feature,
      price: feature.feat.price,
      info: feature.feat.info,
      continious: feature.feat.continious,
      active: feature.active,
      activation_limit: feature.feat.activation_limit(@character.data),
      limit: limit,
      limit_refresh: feature.feat.limit_refresh,
      value: feature_value(feature),
      selected_count: feature.selected_count,
      tokens: feature.tokens,
      tokens_max: feature.tokens ? feature.feat.tokens['limit'] : nil,
      options: feature.feat.options_at(
        choice_level, sheet: self, fire: form_feature && subclass == 'phoenix' && level >= 3
      ),
      max_selected: feature.feat.choice_limit(
        choice_level, ranks: feature_counts.fetch(feature.feat.slug, 1), bonus: choice_bonus(feature.feat.slug)
      ),
      amount: feature_counts[feature.feat.slug].to_i,
      modifiers: transform_modifiers(enabled_modifiers(feature))
    }.compact
  end

  def feature_limit(feat)
    return unless feat.info['limit']

    limit = formula.call(formula: feat.info['limit'], variables: final_formula_variables)
    return limit unless limit && feat.slug == 'spell_school_initiate'

    limit + talent_picks('expanded_spell_school').size
  end

  def feature_value(feature)
    return feature.value if feature.character_id == wild_form

    selected_features.fetch(feature.feat.slug, feature.value)
  end

  def transform_modifiers(value)
    (value || {}).filter_map do |key, values|
      next if values['type'] != 'add'

      [key, formula.call(formula: values['value'], variables: final_formula_variables)]
    end.to_h
  end

  def update_feature_description(feature) # rubocop: disable Metrics/AbcSize
    description = translate(feature.feat.description)
    return if description.blank?

    result = markdown.call(value: description, version: @version)
    result.scan(/\{\{([^}]+)\}\}/).flatten.each do |value|
      variable, default = value.split('|')

      formula_value = feature.feat.description_eval_variables[variable]
      next result.gsub!("{{#{value}}}", default) unless formula_value

      formula_result = formula.call(formula: formula_value, variables: final_formula_variables)
      next result.gsub!("{{#{value}}}", default) unless formula_result

      result.gsub!("{{#{value}}}", formula_result.to_s)
    end
    result
  end

  def class_attacks
    values = []
    values << iron_palm_attack if available_features_slugs.include?('monk_training')
    values << natural_weapon_attack if available_features_slugs.include?('natural_weapon')
    values
  end

  def iron_palm_tags
    styles = Array(selected_features['monk_training']).grep(String).map(&:capitalize)
    styles &= ::Dc20::Character.config.fetch('weaponStyles').keys
    tags = ['b', unarmed_damage ? 'Multi-Faceted' : 'Impact'] + styles + Array(iron_palm_properties)
    tags.index_with { |key| I18n.t("tags.dc20.weapon.title.#{key}") }
  end

  def iron_palm_attack
    {
      name: translate({ en: 'Iron Palm', ru: 'Железная ладонь' }),
      attack_bonus: attack,
      damage: 1 + melee_damage + unarmed_damage.to_i,
      natural_weapon: true,
      dual_wield: natural_dual_wield?,
      damage_types: ['b'],
      features: [],
      features_text: [],
      notes: [],
      ready_to_use: true,
      tags: iron_palm_tags
    }
  end

  def natural_weapon_attack # rubocop: disable Metrics/AbcSize, Metrics/MethodLength, Metrics/PerceivedComplexity
    current_selected_features = wild_form ? wild_form_selected_features : selected_features
    current_feature_slugs = wild_form ? wild_form_selected_features.keys : available_features_slugs

    style, type = natural_weapon_choices(current_selected_features)
    label = ::Dc20::Character.config.dig('damages', type, 'name')
    tags = { type => label ? translate(label) : I18n.t("tags.dc20.weapon.title.#{type}"),
             'Impact' => I18n.t('tags.dc20.weapon.title.Impact') }
    tags[style] = I18n.t("tags.dc20.weapon.title.#{style}") if style
    tags['Reach'] = I18n.t('tags.dc20.weapon.title.Reach') if current_feature_slugs.include?('extended_natural_weapon')
    if current_feature_slugs.include?('retractable_natural_weapon')
      tags['Quick Draw'] = I18n.t('tags.dc20.weapon.title.Quick Draw')
    end
    distance = current_feature_slugs.include?('natural_projectile') ? 10 : nil

    features_text = ::Dc20::Feat.where(slug: (%w[rend venomous_natural_weapon] & current_feature_slugs)).map do |feat|
      markdown.call(value: translate(feat.description), version: @version)
    end

    {
      name: translate({ en: 'Natural Weapon', ru: 'Природное оружие' }),
      natural_weapon: true,
      dual_wield: natural_dual_wield?,
      attack_bonus: attack,
      damage: 1 + melee_damage,
      damage_types: [type],
      distance: distance,
      features: [],
      features_text: features_text,
      notes: [],
      ready_to_use: true,
      tags: tags
    }.compact
  end

  def natural_weapon_choices(choices)
    pieces = choices['natural_weapon'].to_s.split('_')
    style = [pieces.first, choices['natural_weapon_style'].to_s.split('_').last]
      .compact.map(&:capitalize).find { |key| ::Dc20::Character.config['weaponStyles'].key?(key) }
    [style, natural_weapon_damage(pieces.last)]
  end

  def natural_weapon_damage(key)
    return 'fire' if key == 'fire' && wild_form && subclass == 'phoenix' && level >= 3
    return 'poison' if key == 'poison'

    key&.first.presence_in(%w[b p s]) || 'p'
  end

  def wild_form_selected_features
    @wild_form_selected_features ||=
      current_wild_form.feats.includes(:feat).order('feats.origin ASC, feats.created_at ASC').pluck('feats.slug', :value).to_h
  end
end
