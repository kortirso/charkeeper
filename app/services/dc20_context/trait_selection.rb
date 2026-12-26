# frozen_string_literal: true

module Dc20Context
  # Проверяет совместимость и число повторов черт происхождения или дикой формы, рассчитывает их стоимость.
  class TraitSelection
    def initialize(counts, traits, free_trait: nil)
      @free_trait = free_trait
      @counts = counts
      @traits = traits
    end

    def valid?
      return false unless @counts.all? { |slug, amount| valid_trait?(@traits[slug], amount) }

      names = @counts.keys.map { |slug| @traits.fetch(slug).title['en'].presence || slug }
      names.uniq.size == names.size
    end

    def cost
      @counts.sum { |slug, amount| @traits.fetch(slug).info.fetch('price', 0).to_i * amount }
    end

    private

    def valid_trait?(trait, amount)
      return false unless amount.is_a?(Integer) && amount.positive?
      return false unless trait

      repeatable?(trait.info, amount) && requirements_met?(trait.info, amount)
    end

    def repeatable?(info, amount)
      return false if !info['multiple'] && amount > 1

      !info['max'] || amount <= info['max']
    end

    def requirements_met?(info, amount)
      return false if info['requires'] && !@counts.key?(info['requires']) && info['requires'] != @free_trait
      return false if info['per_trait'] && amount > @counts.fetch(info['per_trait'], 0)

      true
    end
  end
end
