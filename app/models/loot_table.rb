# frozen_string_literal: true

class LootTable < ApplicationRecord
  has_many :loot_table_items, dependent: :destroy
  has_many :items, through: :loot_table_items

  scope :active, -> { where(active: true) }
  scope :daggerheart, -> { where(provider: 'daggerheart') }
  scope :external, -> { where.not(source: 'charkeeper') }
end
