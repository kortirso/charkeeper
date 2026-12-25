# frozen_string_literal: true

module Dc20
  class CharacterData
    include StoreModel::Model

    BASE_SAVES = { 'mig' => 0, 'agi' => 0, 'int' => 0, 'cha' => 0 }.freeze

    attribute :level, :integer, default: 1
    attribute :money, :integer, default: 0
    attribute :speeds, array: true, default: { 'ground' => 5 } # ground/swim/climb/flight/glide
    attribute :main_class, :string
    attribute :subclass, :string
    attribute :ancestries, array: true
    attribute :ancestry_feats, array: true, default: {} # Selected traits grouped by the player's ancestry
    attribute :ancestry_features, array: true, default: {} # { 'fighting_style' => 2 }
    attribute :classes, array: true
    attribute :abilities, array: true, default: { 'mig' => -2, 'agi' => -2, 'int' => -2, 'cha' => -2 }
    attribute :save_bonuses, array: true, default: BASE_SAVES
    attribute :health, array: true, default: { 'current' => 1, 'temp' => 0 }
    attribute :stamina_points, array: true, default: { 'current' => 0, 'max' => 0 }
    attribute :mana_points, array: true, default: { 'current' => 0, 'max' => 0 }
    attribute :first_rest_inactive, :boolean
    attribute :exhaustion_dc, :integer, default: 10
    attribute :rest_points, array: true, default: { 'current' => 0, 'max' => 0 }
    attribute :grit_points, array: true, default: { 'current' => 0, 'max' => 0 }
    attribute :combat_expertise, array: true, default: [] # weapon, light_armor, heavy_armor, shield, focuses
    attribute :skill_expertise, array: true, default: [] # компетентность в навыках
    attribute :skill_levels, array: true, default: {} # { 'stealth' => 1 } владение навыками
    attribute :trade_expertise, array: true, default: [] # компетентность в ремеслах
    attribute :trade_levels, array: true, default: {} # { 'arcana' => 1 } владение ремеслами
    attribute :trade_knowledge, array: true, default: {} # { 'Алхимия' => 'int' } известные нестандартные ремёсла
    attribute :language_levels, array: true, default: {} # { 'common' => 2 } владение языками
    attribute :conditions, array: true, default: [] # TODO: deprecated
    attribute :conditions_v2, array: true, default: {}
    attribute :paths, array: true, default: { 'martial' => 0, 'spellcaster' => 0 }
    attribute :maneuvers, array: true, default: []
    attribute :talent_choices, array: true, default: []
    attribute :selected_talents, array: true, default: {}
    attribute :selected_additional_talents, array: true, default: 0
    attribute :selected_features, array: true, default: {} # { 'fighting_style' => ['fighting_style_defense'] }
    attribute :resistances, array: true, default: []
    attribute :spell_class, :string
    attribute :spell_filter, array: true, default: { 'source' => nil, 'schools' => [] }
    attribute :wild_form, :string
    attribute :wild_form_discount_used, :boolean, default: false
    # доступные очки для распределения
    attribute :guide_step, :integer # этап помощи при создании персонажа
    attribute :ancestry_points, :integer, default: 0
    attribute :attribute_points, :integer, default: 12
    attribute :skill_points, :integer, default: 4
    attribute :skill_expertise_points, :integer, default: 0
    attribute :trade_points, :integer, default: 3
    attribute :trade_expertise_points, :integer, default: 0
    attribute :language_points, :integer, default: 2
    attribute :path_points, :integer, default: 0
    attribute :attribute_limit_bonus, :integer, default: 0
    attribute :epic_boons, array: true, default: []
    attribute :epic_boon_points, :integer, default: 0
    attribute :talent_points, :integer, default: 0
    attribute :class_feature_points, :integer, default: 0

    def attribute_limit(at_level=level)
      3 + (at_level / 5) + attribute_limit_bonus
    end

    def remaining_paragon
      return 0 unless subclass == 'paragon'

      [3, 7, 10].count { |minimum| level >= minimum } - spent_paragon
    end

    def remaining_talents
      talent_points + selected_additional_talents + spent_paragon - selected_talents.values.sum
    end

    def spent_paragon
      talent_choices.count { |entry| entry['paragon'] }
    end

    def talent_picks(slug)
      talent_choices.select { |entry| entry['slug'] == slug }.flat_map { |entry| entry['picks'] }
    end

    def sorcerous_origins
      Array(selected_features['innate_power']) | (talent_picks('sorcerous_origin_expansion') & %w[
        ancestral_bloodline awakening_event unstable_soul
      ])
    end

    def improved_origin?(slug)
      (selected_features['innate_power'] == slug && main_class == 'sorcerer' && level >= 5) ||
        talent_picks('sorcerous_origin_expansion').include?("improve_#{slug}")
    end

    def pact_boons
      Array(selected_features['pact_boon']) | talent_picks('expanded_boon').grep(/\Apact_\w+\z/)
    end

    def improved_pacts
      talent_picks('expanded_boon').flat_map do |choice|
        next choice.split('+') if choice.include?('+')

        choice.delete_prefix('improve_') if choice.start_with?('improve_')
      end.compact
    end

    def signature_schools
      Array(selected_features['spell_school_initiate']) | talent_picks('expanded_spell_school')
    end

    def choice_bonus(slug)
      talent_choices.sum { |entry| entry.fetch('choice_bonus', {}).fetch(slug, 0) }
    end
  end

  class Character < Character
    def self.config
      PlatformConfig.data('dc20', version: '1.0.1')
    end

    def self.ancestries
      config['ancestries']
    end

    def self.ancestry_info(race_value)
      config.dig('ancestries', race_value)
    end

    def self.classes_info
      config['classes']
    end

    def self.class_info(class_value)
      config.dig('classes', class_value)
    end

    def self.combat_expertise
      config['combatExpertise']
    end

    def self.skills
      Config.data('dc20', 'skills', version: '1.0.0')
    end

    def self.abilities
      config['abilities']
    end

    def self.summons
      config['summons']
    end

    attribute :data, Dc20::CharacterData.to_type

    def update_lock_key = "character_update_#{id}"

    def decorator(simple: false, version: nil)
      Dc20Decorator.new.call(character: self, simple: simple, version: version)
    end
  end
end
