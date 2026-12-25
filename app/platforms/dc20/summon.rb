# frozen_string_literal: true

module Dc20
  class SummonData
    include StoreModel::Model

    attribute :kind, :string
    attribute :ancestry_features, array: true, default: {} # { 'fighting_style' => 2 }
    attribute :health, array: true, default: [] # Active creatures, with individual HP and traits
  end

  class Summon < Character
    attribute :data, Dc20::SummonData.to_type

    def self.config
      ::Config.data('dc20', 'summons', version: '1.0.0')
    end

    def self.traits(kind)
      config['traits']['general'].merge(config['traits'].fetch(kind, {}))
    end

    def self.valid_traits?(kind, counts)
      available = traits(kind)
      counts.all? do |slug, count|
        trait = available[slug.to_s]
        trait && count.to_s.match?(/\A[1-9]\d*\z/) && (trait['multiple'] || count.to_s == '1')
      end
    end

    def decorator(summoner: nil)
      Dc20::SummonDecorator.new.call(summon: self, summoner: summoner || parent)
    end

    def instances
      data.health.to_a.each_with_index.map do |health, index|
        { 'id' => "legacy-#{index}", 'ancestry_features' => data.ancestry_features.to_h }.merge(health)
      end
    end
  end
end
