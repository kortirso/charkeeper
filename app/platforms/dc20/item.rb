# frozen_string_literal: true

module Dc20
  class ItemData
    include StoreModel::Model

    attribute :price, :integer
  end
end

module Dc20
  class Item < Item
    attribute :data, Dc20::ItemData.to_type

    scope :current, -> { where("info->>'retired' IS DISTINCT FROM 'true'") }
  end
end
