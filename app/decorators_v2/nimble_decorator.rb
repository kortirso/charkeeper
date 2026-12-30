# frozen_string_literal: true

class NimbleDecorator < ApplicationDecoratorV2
  BASE_MODIFIERS = %w[str dex int wil].freeze
  LEGACY_SPELL_OPTIONS = {
    'creeping_death' => { 'roll_type' => 'effect' },
    'dread_visage' => { 'roll_type' => 'effect' },
    'rebuke' => { 'can_miss' => false },
    'shadow_trap' => { 'roll_type' => 'effect' },
    'summon_shadow' => { 'roll_type' => 'text' },
    'thousand_cuts' => { 'advantage' => true },
    'unspeakable_word' => { 'advantage' => true },
    'updraft' => { 'roll_type' => 'effect' },
    'vengeance' => { 'roll_type' => 'effect' }
  }.freeze
  SKIP_MODIFIERS = %w[skills skills-stealth skills-might].freeze

  def call(character:, simple: false, version: nil, skip: [])
    @character = character
    @version = version
    @result = character.data.attributes
    @bonuses = {}
    @set_bonuses = {}
    @hard_set_bonuses = {}

    return self if simple

    calculate_primary_modifiers
    @result['modified_abilities'] = find_modified_abilities
    @result = Nimble::ClassDecorator.new.call(result: @result)

    calculate_primary_abilities
    calculate_modifiers
    apply_modifiers
    calculate_secondary_abilities(skip)
    @result['resources'] = find_resources

    self
  end

  private

  def find_resources
    @character.resources.joins(:custom_resource)
      .hashable_pluck(
        :id, :value, 'custom_resources.name', 'custom_resources.max_value', 'custom_resources.id', 'custom_resources.kind'
      )
  end

  def calculate_primary_modifiers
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
  end

  def calculate_primary_abilities
    @result['key'] = modified_abilities.slice(*keys).values.max
    @result['wounds_max'] = 6
    @result['hit_die_max'] = level
    @result['speed'] = 6
    @result['initiative'] = modified_abilities['dex']
    @result['armor'] = calculate_armor
    @result['shield'] = calculate_shield
  end

  def calculate_modifiers # rubocop: disable Metrics/AbcSize, Metrics/PerceivedComplexity, Metrics/CyclomaticComplexity, Metrics/MethodLength
    # rubocop: disable-next Metrics/BlockLength
    modifiers.each do |modifier|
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
        end
      end
    end
  end

  def apply_modifiers
    @result =
      @result
        .deep_merge(@set_bonuses) { |_key, _oldval, newval| newval }
        .deep_merge(
          @bonuses.except(*(BASE_MODIFIERS + SKIP_MODIFIERS))
        ) { |_key, oldval, newval| oldval.nil? ? nil : (newval + oldval) }
        .deep_merge(@hard_set_bonuses) { |_key, _oldval, newval| newval }
  end

  def calculate_secondary_abilities(skip) # rubocop: disable Metrics/AbcSize
    @result['skills'] = skip.include?(:skills) ? [] : generate_skills_payload
    @result['save_dc'] = 10 + key
    @result['inventory'] = 10 + modified_abilities['str']
    @result['attacks'] = attacks(skip)
    @result['features'] = skip.include?(:features) ? [] : apply_features
    @result['schools'] = %w[wind] if main_class == 'songweaver' && level == 1
    @result['spells'] = skip.include?(:spells) ? [] : apply_spells
    @result['direbeast_forms'] = available_direbeast_forms
  end

  def attacks(skip)
    return [] if skip.include?(:attacks)
    return direbeast_forms[direbeast_form]['attacks'].flat_map { |item| weapon_attacks(item.symbolize_keys) } if direbeast_form

    ([unarmed_attack] + character_weapons.flat_map { |item| weapon_attacks(item) })
  end

  def stormshifter?
    main_class == 'stormshifter'
  end

  def direbeast_forms
    @direbeast_forms ||= Config.data('nimble', 'direbeasts').select { |_, v| v['level'] <= level }
  end

  def available_direbeast_forms
    return unless stormshifter?

    direbeast_forms.transform_values do |v|
      v = v.slice('name', 'description', 'level')
      v['description'] = markdown.call(value: translate(v['description']), version: 0.5)
      v
    end
  end

  def unarmed_attack
    return zephyr_unarmed_attack if main_class == 'zephyr'

    {
      name: translate({ en: 'Unarmed', ru: 'Безоружная' }),
      damage: '1d4',
      damage_bonus: modified_abilities['str'] + @bonuses['str-melee'].to_i,
      ready_to_use: true,
      critable: false,
      tags: { 'bludge' => I18n.t('tags.nimble.weapon.title.bludge') }
    }
  end

  def zephyr_unarmed_attack
    {
      name: translate({ en: 'Unarmed', ru: 'Безоружная' }),
      damage: '1d4',
      damage_bonus: modified_abilities['str'] + @bonuses['str-melee'].to_i,
      ready_to_use: true,
      critable: true,
      tags: { 'bludge' => I18n.t('tags.nimble.weapon.title.bludge') }
    }
  end

  def weapon_attacks(item)
    primary, alternative = item.fetch(:items_info).values_at('weapon_skill', 'alternative_weapon_skill')
    return [calculate_attack(item, primary)] if alternative.blank?

    [primary, alternative].map { |ability| calculate_attack(item, ability, suffix: ability.upcase) }
  end

  def calculate_attack(item, ability, suffix: nil) # rubocop: disable Metrics/AbcSize, Metrics/CyclomaticComplexity, Metrics/PerceivedComplexity
    tags =
      item.dig(:items_info, 'damage_type').split('/').index_with { |type| I18n.t("tags.nimble.weapon.title.#{type}") }
        .merge(item.dig(:items_info, 'tooltips').index_with { |type| I18n.t("tags.nimble.weapon.title.#{type}") })
    tags['2handed'] = I18n.t('tags.nimble.weapon.title.2handed') if item.dig(:items_info, 'burden') == 2
    tags['load'] = I18n.t('tags.nimble.weapon.title.load', value: item.dig(:items_info, 'load')) if item.dig(:items_info, 'load')
    {
      name: [
        item[:name].is_a?(Hash) ? translate(item[:name]) : (item[:name] || translate(item[:items_name])),
        suffix
      ].compact.join(' · '),
      range: item.fetch(:items_info).values_at('range', 'reach').compact.first,
      damage: item.dig(:items_info, 'damage'),
      damage_bonus: ability == 'level' ? level : damage_bonus(ability, item),
      notes: item[:notes] || [],
      ready_to_use: item.dig(:states, 'hands').to_i.positive?,
      critable: ability == 'level' || weapons.include?("#{item.dig(:items_info, 'type')}-#{ability}"),
      tags: tags,
      features: item[:items_info]['features']&.map { |item| markdown.call(value: translate(item), version: 0.5) } || [],
      modifiers: transform_modifiers(item[:items_modifiers]).merge(transform_modifiers(item[:modifiers]))
    }.compact
  end

  def damage_bonus(ability, item)
    modified_abilities[ability] + @bonuses["#{ability}-#{item.dig(:items_info, 'type')}"].to_i
  end

  def find_modified_abilities
    abilities.merge(@bonuses.slice(*BASE_MODIFIERS)) { |_key, oldval, newval| newval + oldval }
  end

  def generate_skills_payload
    Config.data('nimble', 'skills').map { |slug, values| skill_payload(slug, values) }
  end

  def skill_payload(slug, values)
    skill_level = skill_levels[slug].to_i
    modifier = modified_abilities[values['ability']] + skill_level + @bonuses['skills'].to_i + @bonuses["skills-#{slug}"].to_i
    {
      slug: slug,
      name: translate(values['name']),
      ability: values['ability'],
      modifier: [modifier, 10].min,
      level: skill_level
    }
  end

  def calculate_armor
    return modified_abilities['dex'] if equiped_armor_info.nil?

    formula.call(formula: equiped_armor_info.dig(:items_info, 'ac'), variables: formula_variables).to_i
  end

  def calculate_shield
    equiped_shield_info&.dig('ac').to_i
  end

  def equiped_armor_info
    active_items.find { |item| item[:items_kind] == 'armor' }
  end

  def equiped_shield_info
    @equiped_shield_info ||= active_items.find { |item| item[:items_kind] == 'shield' }&.dig(:items_info)
  end

  def character_weapons
    @character
      .items
      .joins(:item)
      .where(items: { kind: 'weapon' })
      .hashable_pluck('items.slug', 'items.name', 'items.info', 'items.modifiers', :notes, :states, :name, :modifiers)
  end

  def modifiers
    @modifiers ||=
      character_modifiers + feature_modifiers +
        active_items_and_weapon_in_hands.pluck(:items_modifiers).compact_blank +
        active_items_and_weapon_in_hands.pluck(:modifiers).compact_blank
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

  def available_features
    @available_features ||=
      @character.feats.joins(:feat).includes(:feat).order('feats.origin ASC, feats.created_at ASC')
        .where(ready_to_use: [true, nil])
        .where("COALESCE(feats.info->>'retired', 'false') = 'false'")
        .where("COALESCE((feats.conditions->>'level')::integer, 0) <= ?", level)
  end

  def base_formula_variables
    @base_formula_variables ||=
      {
        level: level,
        no_armor: equiped_armor_info.nil?
      }
  end

  def formula_variables
    @formula_variables ||= base_formula_variables.merge(modified_abilities).merge(hit_die: hit_die)
  end

  def final_formula_variables
    @final_formula_variables ||=
      formula_variables.merge({
        key: key,
        spell_scaling: level / 5,
        wounds_spent: wounds_spent,
        combat_tactic: combat_tactic.to_i,
        combat_dice: combat_dice.to_i
      })
  end

  def apply_features
    available_features.filter_map do |feature|
      next if feature.feat.kind == 'hidden'

      feature_payload(feature).merge(used_count: feature.used_count)
    end
  end

  def feature_payload(feature) # rubocop: disable Metrics/AbcSize, Metrics/MethodLength, Metrics/PerceivedComplexity
    limit =
      feature.feat.info['limit'] ? formula.call(formula: feature.feat.info['limit'], variables: final_formula_variables) : nil
    tokens_max =
      feature.tokens ? formula.call(formula: feature.feat.tokens['limit'], variables: final_formula_variables) : nil
    {
      id: feature.id,
      slug: feature.feat.slug || feature.id,
      kind: feature.feat.kind,
      title: translate(feature.feat.title),
      raw: translate(feature.feat.description),
      description: update_feature_description(feature.feat),
      origin: feature.feat.origin,
      origin_value: feature.feat.origin_value,
      price: feature.feat.price,
      info: feature.feat.info,
      continious: feature.feat.continious,
      active: feature.active,
      limit: limit,
      limit_refresh: feature.feat.limit_refresh,
      value: feature.value,
      selected_count: feature.selected_count,
      tokens: feature.tokens,
      tokens_max: feature.tokens ? (tokens_max || 'none') : nil,
      options: feature.feat.options,
      dice_settings: feature.feat.dices&.transform_values { |value|
        formula.call(formula: value, variables: final_formula_variables)
      },
      dices: feature.dices,
      modifiers: feature.feat.continious && !feature.active ? nil : transform_modifiers(feature.feat.modifiers)
    }.compact
  end

  def transform_modifiers(value)
    (value || {}).filter_map do |key, values|
      next if values['type'] != 'add'

      [key, formula.call(formula: values['value'], variables: final_formula_variables)]
    end.to_h
  end

  def apply_spells
    spells_relation.filter_map do |spell|
      next if spell.info['retired']

      tier_limit = spell.origin_values.present? ? [spell_level.to_i, 0].max : spell_level.to_i
      next if spell.info['level'].to_i > tier_limit

      feature_spell_payload(spell)
    end.sort_by { |spell| spell.dig(:info, 'level').to_i }
  end

  def spells_relation
    learned_slugs = (learned_spells || {}).values.flatten
    general = ::Nimble::Feat.where(origin: :spell, origin_value: Array(schools))
      .where('COALESCE(cardinality(origin_values), 0) = 0')
      .where("COALESCE(info->>'secret', 'false') = 'false'")
    learned = ::Nimble::Feat.where(origin: %i[spell utility_spell], slug: learned_slugs)
      .where('COALESCE(cardinality(origin_values), 0) = 0')
    class_spells = ::Nimble::Feat.where(origin: :spell).where('? = ANY(origin_values)', main_class)

    general.or(learned).or(class_spells)
  end

  def feature_spell_payload(spell) # rubocop: disable Metrics/AbcSize
    {
      id: spell.id,
      slug: spell.slug,
      title: translate(spell.title),
      description: update_feature_description(spell),
      origin: spell.origin,
      origin_value: spell.origin_value,
      info: spell_info(spell),
      range: formula.call(formula: spell.info['range'], variables: final_formula_variables) || spell.info['range'].to_i,
      damage: spell_damage(spell),
      damage_bonus: formula.call(
        formula: spell.info['damage_bonus'], variables: final_formula_variables
      ) || spell.info['damage_bonus'].to_i
    }.compact
  end

  def spell_damage(spell)
    info = spell.info
    if info['dice_count'] && info['dice_size']
      count = formula.call(formula: info['dice_count'], variables: final_formula_variables)
      return "#{count.to_i}d#{info['dice_size']}" if count
    end

    formula.call(formula: info['damage'], variables: final_formula_variables) || info['damage']
  end

  def spell_info(spell)
    LEGACY_SPELL_OPTIONS.fetch(spell.slug, {}).merge(spell.info.except('range', 'damage', 'damage_bonus'))
  end

  def update_feature_description(feat)
    description = translate(feat.description)
    return if description.blank?

    markdown.call(value: description, version: @version).gsub(/\{\{([^}]+)\}\}/) do
      variable, default = Regexp.last_match(1).split('|')
      formula_value = feat.description_eval_variables[variable]
      next default.to_s unless formula_value

      computed = formula.call(formula: formula_value, variables: final_formula_variables)
      (computed || default).to_s
    end
  end
end
