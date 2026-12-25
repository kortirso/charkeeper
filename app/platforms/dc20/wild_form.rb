# frozen_string_literal: true

module Dc20
  class WildFormData
    include StoreModel::Model

    SKILLS = %w[acrobatics athletics awareness intimidation stealth survival].freeze

    attribute :small, :boolean, default: false
    attribute :rebirth, :boolean, default: false
    attribute :skill_choices, array: true, default: []
    attribute :additional_mana, :integer, default: 0
    attribute :available, :boolean, default: false
    attribute :requires_discount, :boolean, default: false
    attribute :ancestry_features, array: true, default: {} # { 'fighting_style' => 2 }
    attribute :health, array: true, default: { 'current' => 3, 'temp' => 0, 'max' => 3 }

    def self.valid_skills?(choices, count)
      return false unless choices.size == count * 2

      choices.each_slice(2).all? do |first, second|
        SKILLS.include?(first) && (SKILLS.include?(second) || second == 'expertise')
      end
    end

    def skill_limit_bonus?(slug)
      skill_choices.each_slice(2).any? { |first, second| first == slug && second == 'expertise' }
    end
  end

  class WildForm < Character
    attribute :data, Dc20::WildFormData.to_type

    def self.rebirth?(data)
      data.main_class == 'druid' && data.subclass == 'phoenix' && data.level >= 10
    end

    def self.perfected?(data)
      data.main_class == 'druid' && data.level >= 9
    end
  end
end
