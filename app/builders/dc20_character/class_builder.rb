# frozen_string_literal: true

module Dc20Character
  class ClassBuilder
    def call(result:)
      table = Dc20Context::ClassTable.new(result.fetch(:main_class))
      stats = table.at(1)
      result.merge(
        combat_expertise: table.training,
        health: { current: stats.fetch(:hp), temp: 0 },
        mana_points: { current: stats.fetch(:mp, 0) },
        stamina_points: { current: stats.fetch(:sp, 0) }
      )
    end
  end
end
