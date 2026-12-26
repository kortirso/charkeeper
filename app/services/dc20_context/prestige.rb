# frozen_string_literal: true

module Dc20Context
  # Рассчитывает награды за уровни с 11-го по 20-й, прибавку к здоровью и число доступных эпических даров.
  module Prestige
    BOON_LEVELS = [15, 20].freeze
    SKILL_POINTS = { 11 => 1, 13 => 1, 15 => 2, 16 => 1, 18 => 1, 20 => 2 }.freeze

    def self.gains(level)
      return {} unless level.between?(11, 20)

      points = { path_points: 1 }
      points[BOON_LEVELS.include?(level) ? :epic_boon_points : :talent_points] = 1
      points[:skill_points] = SKILL_POINTS[level] if SKILL_POINTS.key?(level)
      if [13, 15, 18, 20].include?(level)
        points[:attribute_points] = 1
        points[:trade_points] = 1
      end
      points
    end

    def self.boon_limit(level)
      BOON_LEVELS.count { |minimum| level >= minimum }
    end

    def self.health(level, might)
      return 0 if level <= 10

      2 + might + (level - 11)
    end
  end
end
