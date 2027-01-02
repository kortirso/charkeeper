# frozen_string_literal: true

module Daggerheart
  class ItemData
    include StoreModel::Model
  end
end

module Daggerheart
  class Item < Item
    LOOT_TABLES = %w[item consumables].freeze

    attribute :data, Daggerheart::ItemData.to_type

    def self.loot(type:, dices: 1)
      dices = dices.to_i
      dices = 6 unless dices.between?(1, 6)
      type = 'item' if LOOT_TABLES.exclude?(type)

      table = Config.data('daggerheart', 'loot_tables')[type]
      roll = Charkeeper::Container.resolve('roll').call(dice: "#{dices}d12")

      # the first item is for roll 1, and 6d12 can be higher than the last roll of the table
      find_by(slug: table[roll.clamp(1, table.size) - 1])
    end
  end
end
