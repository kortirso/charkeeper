# frozen_string_literal: true

class Dc20Decorator < ApplicationDecoratorV2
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
    calculate_modifiers
    apply_modifiers
    calculate_secondary_abilities

    self
  end

  private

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
    @result['skills'] = generate_skills_payload
    @result['trades'] = generate_trades_payload
    @result['mana_spend_limit'] = combat_mastery
    @result['stamina_spend_limit'] = combat_mastery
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
    @result['size'] = 'medium'
    @result['max_grit_points'] = 0
    @result['damages'] = []
  end

  def training
    types = combat_expertise.map { |type| %w[light_shield heavy_shield].include?(type) ? 'shield' : type }
    types |= Dc20::ClassTable::MARTIAL_TRAINING if paths['martial'].positive?
    types << 'focuses' if paths['spellcaster'].positive?
    types.uniq
  end

  def calculate_wild_form
    return unless wild_form

    @result['max_mana_points'] = 0
    @result['max_stamina_points'] = 0
    @result['max_health'] = current_wild_form.data.health.fetch('max', 3)
    @result['speeds'] = { 'ground' => 5 }
    @result['health'] = current_wild_form.data.health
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
          @result[key] ||= []
          if value['value'][0].is_a?(Array)
            @result[key].push(*value['value'])
          else
            @result[key] << value['value']
          end
          @result[key] = @result[key].uniq
        elsif value['type'] == 'flat_concat'
          @result[key] ||= []
          @result[key] << value['value']
          @result[key] = @result[key].flatten.uniq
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
    @result['maneuver_points'] = maneuver_points
    @result['spells'] = spells + paths['spellcaster']
    @result['spells'] += 1 if paths['spellcaster'].positive? && Dc20::ClassTable::MARTIAL_CLASSES.include?(main_class)
    @result['health'] = health.merge(
      'death_threshold' => 0 - modified_abilities['prime'] - combat_mastery,
      'max' => max_health,
      'bloodied' => (threshold_health / 2.0).ceil,
      'well_bloodied' => (threshold_health / 4.0).ceil
    )
    @result['damages'] = calc_resistances
    @result['combat_expertise'] = training
    @result['attacks'] = calc_attacks.each { |item| add_hit_damage(item) }
    @result['untrained_equipment'] = calc_untrained_equipment
    @result['features'] = apply_features
    @result['save_advantages'] = class_save_advantages
    @result['cantrips'] = 0
    @result['precision_defense'] = { default: pd_base, heavy: pd_base + 5, brutal: pd_base + 10 }
    @result['area_defense'] = { default: ad_base, heavy: ad_base + 5, brutal: ad_base + 10 }
    @result['speeds'] = speeds.transform_values { |item| item&.zero? ? speeds['ground'] : item }.compact
    @result['wild_form_available'] = available_features_slugs.include?('wild_form')
    @result['wild_forms'] = find_wild_forms
  end

  def class_save_advantages
    active = features.select { |feat| feat[:active] }.pluck(:slug)
    bonuses = BASE_MODIFIERS.index_with(0)
    bonuses['agi'] += 1 if available_features_slugs.include?('expert_swashbuckler')
    rage_advantages.each { |slug| bonuses[slug] += 1 } if active.include?('rage')
    overload_penalties.each { |slug| bonuses[slug] -= 1 } if active.include?('overload_magic')
    bonuses
  end

  def rage_advantages
    available_features_slugs.include?('ancestral_guardian') ? BASE_MODIFIERS : %w[mig agi]
  end

  def overload_penalties
    return [] if available_features_slugs.include?('expert_spellweaver')

    available_features_slugs.include?('exacting_hand') ? %w[mig agi] : BASE_MODIFIERS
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
        when 'focus' then 'focuses' if item.dig(:states, 'hands').to_i.positive?
        end
      type if combat_expertise.exclude?(type)
    end.uniq
  end

  def add_hit_damage(item)
    impact = item[:tags].key?('Impact') ? 1 : 0
    base = item[:damage].to_i
    item[:heavy_damage] = base + tier + impact
    item[:brutal_damage] = base + (2 * tier) + impact
    item[:critical_bonus] = tier + (item[:natural_weapon] ? impact : 0)
  end

  def calc_attacks
    return [natural_weapon_attack].compact if wild_form

    [unarmed_attack, shield_attack, class_attacks].flatten.compact + character_weapons.map { |item| calculate_attack(item) }
  end

  def find_modified_abilities
    values = abilities.merge(@bonuses.slice(*BASE_MODIFIERS)) { |_key, oldval, newval| [newval + oldval, ability_limit].min }
    values['prime'] = values.values.max
    return values unless wild_form

    values.merge(@wild_bonuses.slice(*BASE_MODIFIERS)) do |_key, oldval, newval|
      [newval + oldval, ability_limit].min
    end
  end

  def ability_limit
    return 7 if level >= 20
    return 6 if level >= 15
    return 5 if level >= 10
    return 4 if level >= 5

    3
  end

  def find_wild_forms
    return [] unless wild_form_available

    ::Dc20::WildForm.where(parent_id: @character.id).pluck(:id, :name).to_h
  end

  def generate_skills_payload
    Config.data('dc20', 'skills', version: '1.0.0').map { |slug, values| skill_payload(slug, values) }
  end

  def skill_payload(slug, values)
    level = skill_levels[slug].to_i
    {
      slug: slug,
      name: translate(values['name']),
      ability: values['ability'],
      modifier: modified_abilities[values['ability']] + (level * 2) - conditions_v2['exhaustion'].to_i,
      level: level,
      class_expertise: available_features_slugs.include?('roguish_finesse'),
      expertise: skill_expertise.include?(slug)
    }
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
      modifier: modified_abilities[ability] + (level * 2) - conditions_v2['exhaustion'].to_i,
      level: level,
      expertise: trade_expertise.include?(slug)
    }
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
      damage: melee_damage,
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
      equiped_shield_info['features']
        .index_with { |type| I18n.t("tags.dc20.weapon.title.#{type}") }
        .merge({ 'b' => I18n.t('tags.dc20.weapon.title.b') })

    {
      name: translate({ en: 'Shield attack', ru: 'Удар щитом' }),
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

  def calculate_attack(item) # rubocop: disable Metrics/AbcSize
    result = {
      name: item[:name] || translate(item[:items_name]),
      attack_bonus: attack,
      distance: item.dig(:items_info, 'distance'),
      damage: item.dig(:items_info, 'damage').to_i + (item.dig(:items_info, 'range') == 'melee' ? melee_damage : 0),
      damage_types: item.dig(:items_info, 'damage_types'),
      features: item.dig(:items_info, 'features'),
      features_text: [],
      notes: item[:notes] || [],
      ready_to_use: item.dig(:states, 'hands').to_i.positive?,
      weapon_untrained: combat_expertise.exclude?('weapon'),
      tags: item.dig(:items_info, 'damage_types').index_with { |type| I18n.t("tags.dc20.weapon.title.#{type}") },
      modifiers: transform_modifiers(item[:items_modifiers]).merge(transform_modifiers(item[:modifiers]))
    }

    result[:features] += item.dig(:items_info, 'styles') if combat_expertise.include?('weapon')
    result[:tags] =
      result[:tags].merge(result[:features].index_with { |feature| I18n.t("tags.dc20.weapon.title.#{feature}") })
    result[:features] = []

    result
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
        character_modifiers + feature_modifiers + condition_modifiers +
          active_items_and_weapon_in_hands.pluck(:items_modifiers).compact_blank +
          active_items_and_weapon_in_hands.pluck(:modifiers).compact_blank
      end
  end

  def wild_modifiers
    @wild_modifiers ||=
      current_wild_form.feats.includes(:feat).order('feats.origin ASC, feats.created_at ASC')
        .hashable_pluck(:active, 'feats.continious', 'feats.modifiers', 'feats.slug')
        .select { |feat| !feat[:feats_continious] || feat[:active] }
        .flat_map { |item| repeated_modifiers(item) }
  end

  def repeated_modifiers(item)
    return [] if item[:feats_slug] == 'healthy'

    count = current_wild_form.data.ancestry_features.fetch(item[:feats_slug], 1)
    Array.new(count, item[:feats_modifiers])
  end

  def active_items_and_weapon_in_hands
    active_items.select { |item| item[:items_kind] != 'weapon' || item[:states]['hands'].positive? }
  end

  def active_items
    @active_items ||=
      @character
        .items
        .where("states->>'hands' != ? OR states->>'equipment' != ?", '0', '0')
        .joins(:item)
        .hashable_pluck('items.kind', 'items.info', 'items.modifiers', :modifiers, :states)
  end

  def character_modifiers
    @character.bonuses.where(enabled: true).pluck(:value).flatten
  end

  def feature_modifiers
    available_features
      .hashable_pluck(:active, 'feats.continious', 'feats.modifiers')
      .select { |feat| !feat[:feats_continious] || feat[:active] }
      .pluck(:feats_modifiers)
      .compact_blank
  end

  def druid_feature_modifiers
    druid_available_features
      .hashable_pluck(:active, 'feats.continious', 'feats.modifiers')
      .select { |feat| !feat[:feats_continious] || feat[:active] }
      .pluck(:feats_modifiers)
      .compact_blank
  end

  def druid_available_features
    @character.feats
      .includes(:feat)
      .order('feats.origin ASC, feats.created_at ASC')
      .where(feats: { origin_value: %w[druid phoenix rampant_growth] })
      .where(ready_to_use: [true, nil])
  end

  def condition_modifiers
    Config.data('dc20', 'conditions', version: '0.11')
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

  def calc_resistances
    effects = (resistances + damages).flat_map do |type, kind, value|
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
    feature_counts = form_feature ? current_wild_form.data.ancestry_features : ancestry_features
    limit =
      feature.feat.info['limit'] ? formula.call(formula: feature.feat.info['limit'], variables: final_formula_variables) : nil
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
      limit: limit,
      limit_refresh: feature.feat.limit_refresh,
      value: feature.value,
      selected_count: feature.selected_count,
      tokens: feature.tokens,
      tokens_max: feature.tokens ? feature.feat.tokens['limit'] : nil,
      options: feature.feat.options,
      amount: feature_counts[feature.feat.slug].to_i,
      modifiers: feature.feat.continious && !feature.active ? nil : transform_modifiers(feature.feat.modifiers)
    }.compact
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

  def iron_palm_attack
    tags = { 'b' => I18n.t('tags.dc20.weapon.title.b'), 'Fist' => I18n.t('tags.dc20.weapon.title.Fist') }
    keys = selected_features['monk_training']
    keys&.each { |key| tags[key.capitalize] = I18n.t("tags.dc20.weapon.title.#{key.capitalize}") }
    {
      name: translate({ en: 'Iron Palm', ru: 'Железная ладонь' }),
      attack_bonus: attack,
      damage: 2 + melee_damage,
      damage_types: ['b'],
      features: [],
      features_text: [],
      notes: [],
      ready_to_use: true,
      tags: tags
    }
  end

  def natural_weapon_attack # rubocop: disable Metrics/AbcSize, Metrics/MethodLength, Metrics/PerceivedComplexity
    current_selected_features = wild_form ? wild_form_selected_features : selected_features
    current_feature_slugs = wild_form ? wild_form_selected_features.keys : available_features_slugs

    type =
      if current_selected_features['natural_weapon']
        current_selected_features['natural_weapon'].split('_')[-1][0]
      else
        'p'
      end
    tags = { type => I18n.t("tags.dc20.weapon.title.#{type}"), 'Impact' => I18n.t('tags.dc20.weapon.title.Impact') }
    tags['Reach'] = I18n.t('tags.dc20.weapon.title.Reach') if current_feature_slugs.include?('extended_natural_weapon')
    if current_feature_slugs.include?('retractable_natural_weapon')
      tags['Quick Draw'] = I18n.t('tags.dc20.weapon.title.quick_draw')
    end
    distance = current_feature_slugs.include?('natural_projectile') ? 10 : nil
    if current_selected_features['natural_weapon_style']
      style = current_selected_features['natural_weapon_style'].split('_')[-1].capitalize
      tags[style] = I18n.t("tags.dc20.weapon.title.#{style}")
    end

    features_text = ::Dc20::Feat.where(slug: (%w[rend venomous_natural_weapon] & current_feature_slugs)).map do |feat|
      markdown.call(value: translate(feat.description), version: @version)
    end

    {
      name: translate({ en: 'Natural Weapon', ru: 'Природное оружие' }),
      natural_weapon: true,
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

  def wild_form_selected_features
    @wild_form_selected_features ||=
      current_wild_form.feats.includes(:feat).order('feats.origin ASC, feats.created_at ASC').pluck('feats.slug', :value).to_h
  end
end
