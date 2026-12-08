# frozen_string_literal: true

class LootTableItem < ApplicationRecord
  belongs_to :loot_table
  belongs_to :item
end
