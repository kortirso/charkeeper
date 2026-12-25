# frozen_string_literal: true

module Dc20
  class Allocation
    def initialize(input)
      @input = input
      @data = input.fetch(:character).data
      @level = input.fetch(:level, @data.level)
    end

    def valid?
      return false unless @level.between?(@data.level, @data.level.next)

      valid_attributes? && valid_mastery?(:skill) && valid_mastery?(:trade) && valid_conditions?
    end

    def remaining_attributes
      [starting_total - @input.fetch(:abilities).values.sum, 0].max
    end

    private

    def valid_attributes?
      abilities = @input[:abilities]
      rolls = @input[:starting_rolls]
      return false if rolls && !initial_roll?
      return true unless abilities

      limit = @data.attribute_limit(@level)
      return false if abilities.any? { |key, value| value > [limit, @data.abilities.fetch(key.to_s)].max }

      @data.guide_step != 1 || valid_starting_total?(abilities.values)
    end

    def valid_starting_total?(scores)
      total = starting_total
      return false if scores.sum > total

      rolls = @input[:starting_rolls]
      return true unless rolls
      return true if scores.sort.zip(rolls.sort).all? { |score, roll| score >= roll }

      # Prime Modifier Insurance allows a transfer after the starting points are spent.
      scores.sum == total && rolls.max < 3 && scores.max > rolls.max
    end

    def initial_roll?
      @input.key?(:abilities) && @data.guide_step == 1 && @data.level == 1
    end

    # Four rolls plus two points replace the point-buy total of four.
    def starting_total
      rolls = @input[:starting_rolls]
      @data.abilities.values.sum + @data.attribute_points + (rolls ? rolls.sum - 2 : 0)
    end

    def valid_mastery?(kind)
      key = :"#{kind}_levels"
      expertise = :"#{kind}_expertise"
      return true unless @input.key?(key) || @input.key?(expertise)

      previous = @data[key]
      ranks = @input.fetch(key, previous).stringify_keys
      trained = @input.fetch(expertise, @data[expertise])
      removed = @data[expertise] - trained
      ranks.all? do |slug, rank|
        next false unless rank.is_a?(Integer) && rank >= 0
        next true if rank <= previous.fetch(slug, 0) && removed.exclude?(slug)

        rank <= mastery_limit(kind, slug, trained)
      end
    end

    def mastery_limit(kind, slug, trained)
      base = 1 + (@level / 5)
      return 5 if base >= 5

      rows = kind == :skill ? sheet.skills : sheet.trades
      bonus = trained.include?(slug) || rows.any? { |row| row[:slug] == slug && row[:class_expertise] }
      bonus ? base + 1 : base
    end

    def valid_conditions?
      return true unless @input.key?(:conditions_v2) && @data.epic_boons.any?

      @input[:conditions_v2].none? do |key, count|
        sheet.condition_immunities.include?(key.to_s) && count.to_i > @data.conditions_v2[key.to_s].to_i
      end
    end

    def sheet
      @sheet ||= @input.fetch(:character).decorator
    end
  end
end
