# frozen_string_literal: true

module Dc20
  class ClassTable
    # Cumulative values for levels 1–10, before attributes, paths and features.
    MARTIAL = {
      hp: [9, 10, 12, 13, 15, 16, 18, 19, 21, 23],
      sp: [2, 2, 3, 3, 4, 4, 5, 5, 6, 7],
      maneuvers: [2, 2, 3, 3, 4, 4, 5, 5, 6, 7]
    }.freeze
    SPELLCASTER = {
      hp: [7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
      mp: [6, 6, 9, 9, 12, 12, 15, 15, 18, 21],
      spells: [4, 4, 5, 5, 6, 6, 7, 7, 8, 9]
    }.freeze
    SPELLBLADE = {
      hp: [8, 9, 10, 11, 13, 14, 15, 16, 18, 19],
      sp: [1, 1, 1, 1, 2, 2, 2, 2, 3, 3],
      maneuvers: [1, 1, 1, 1, 2, 2, 2, 2, 3, 3],
      mp: [3, 3, 6, 6, 6, 6, 9, 9, 9, 12],
      spells: [2, 2, 3, 3, 3, 3, 4, 4, 4, 4]
    }.freeze

    MARTIAL_CLASSES = %w[barbarian champion commander hunter monk rogue].freeze
    MARTIAL_TRAINING = %w[weapon light_armor heavy_armor shield].freeze

    def self.gains(level)
      points = {}
      if [3, 5, 8, 10, 13, 15, 18, 20].include?(level)
        points[:attribute_points] = 1
        points[:trade_points] = 1
      end
      points[:skill_points] = 1 if [3, 6, 8, 11, 13, 16, 18].include?(level)
      points[:skill_points] = 2 if [5, 10, 15, 20].include?(level)
      points[:ancestry_points] = 2 if level == 5
      if [2, 4, 6, 8].include?(level) || level > 10
        points[:path_points] = 1
        points[[15, 20].include?(level) ? :epic_boon_points : :talent_points] = 1
      end
      points
    end

    def initialize(main_class)
      @main_class = main_class
    end

    def training
      case @main_class
      when 'monk', 'rogue' then %w[weapon light_armor]
      when 'spellblade' then %w[weapon light_armor shield focuses]
      when *MARTIAL_CLASSES then MARTIAL_TRAINING.dup
      else %w[light_armor focuses]
      end
    end

    def at(level)
      table.transform_values { |values| values.fetch(level.clamp(1, 10) - 1) }
    end

    private

    def table
      return SPELLBLADE if @main_class == 'spellblade'
      return MARTIAL if MARTIAL_CLASSES.include?(@main_class)

      SPELLCASTER
    end
  end
end
