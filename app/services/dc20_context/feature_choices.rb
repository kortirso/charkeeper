# frozen_string_literal: true

module Dc20Context
  # Проверяет выбранные варианты черт и пересчитывает полученные за них очки при изменении выбора.
  class FeatureChoices
    POINTS = {
      'divine_domain' => { 'ancestral_domain' => [:ancestry_points, 2], 'knowledge_domain' => [:skill_points, 4] },
      'favored terrain' => { 'urban' => [:skill_points, 3], 'forest' => [:skill_points, 3], 'swamp' => [:trade_points, 3] }
    }.freeze
    LISTS = ['divine_domain', 'favored terrain', 'monstrous_concoctions', 'monk_stance', 'monk_training',
             'spellblade_disciplines', 'rune_weapon', 'arcane_sigil'].freeze
    PARENTS = (LISTS + %w[wild_speech pact_boon]).freeze
    SINGLE = %w[
      attribute_decrease draconic_origin fiendborn_origin natural_weapon swim_speed
      divine_damage magic_domain magic_domain_2 magic_domain_3 wild_speech meditation astral_awakening magus
      spell_warder innate_power pact_boon improved_pact_armor aspect_of_the_trickster spell_school_initiate
    ].freeze

    def self.valid_option?(feat, value, level:, ranks:, fire: false, sheet: nil)
      options = feat.options_at(level, fire: fire, sheet: sheet)
      return false unless options.is_a?(Hash)
      return options.key?(value) if SINGLE.include?(feat.slug)

      limit = feat.choice_limit(level, ranks: ranks, bonus: sheet&.choice_bonus(feat.slug).to_i) || options.size
      value.is_a?(Array) && value.size <= limit && value.uniq == value && (value - options.keys).empty?
    end

    def initialize(character, choices)
      @character = character
      @sheet = character.decorator(simple: true)
      @previous = @sheet.selected_features
      @choices = choices.stringify_keys
    end

    def valid?
      changed = (LISTS + SINGLE + %w[keen_sense]).reject { |key| @choices[key] == @previous[key] }
      return true if changed.empty?

      feats = Dc20::Feat.where(id: @character.feats.select(:feat_id), slug: changed).index_by(&:slug)
      changed.all? { |key| valid_choice?(feats[key], @choices[key]) }
    end

    def apply_points(input)
      POINTS.each do |list, rewards|
        rewards.each do |key, (field, amount)|
          delta = selected(@choices, list, key) - selected(@previous, list, key)
          next if delta.zero?

          input[field] = input.fetch(field, @character.data[field]) + (delta * amount)
        end
      end
    end

    private

    def selected(choices, list, key)
      Array(choices[list]).include?(key) ? 1 : 0
    end

    def valid_choice?(feat, value)
      return true if value.nil?
      return false unless feat

      level = feat.choice_level(@character.data)
      ranks = @sheet.ancestry_features.fetch(feat.slug, 1)
      self.class.valid_option?(feat, value, level: level, ranks: ranks, sheet: @sheet)
    end
  end
end
