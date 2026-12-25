# frozen_string_literal: true

module Dc20
  class AncestrySelection
    def self.limit(data)
      data&.main_class == 'sorcerer' && data.selected_features['innate_power'] == 'ancestral_bloodline' ? 3 : 2
    end

    def self.saved(character)
      data = character.data
      return data.ancestry_feats if data.ancestry_feats.present?

      character.feats.joins(:feat).where(feats: { origin: 0 })
        .pluck('feats.origin_value', 'feats.slug')
        .group_by(&:first)
        .transform_values { |pairs| pairs.flat_map { |_, slug| [slug] * data.ancestry_features.fetch(slug, 1) } }
    end

    def initialize(selection, character: nil)
      @selection = (selection || {}).stringify_keys
      @character = character
    end

    def valid?
      return false unless valid_lists?
      return false unless TraitSelection.new(counts, traits).valid?
      return false if prices.count(0) > 1 || prices.select(&:negative?).sum < -2

      @character ? remaining >= 0 : remaining.zero?
    end

    def remaining
      budget = @character ? @character.data.ancestry_points + saved_cost : 5
      budget - prices.sum
    end

    private

    def valid_lists?
      return false unless @selection.size.between?(1, self.class.limit(@character&.data))
      return false unless @selection.values.all? { |slugs| slugs.is_a?(Array) && slugs.present? && slugs.all?(String) }

      @selection.all? { |ancestry, slugs| available?(ancestry, slugs) }
    end

    def saved
      @saved ||= @character ? self.class.saved(@character) : {}
    end

    def counts
      @counts ||= @selection.values.flatten.tally
    end

    def traits
      @traits ||= Feat.where(origin: 'ancestry', slug: counts.keys | saved.values.flatten).index_by(&:slug)
    end

    def available?(ancestry, slugs)
      return false unless Character.ancestries.key?(ancestry)
      return false if ancestry == 'beastborn' && !saved.key?(ancestry)

      slugs.all? do |slug|
        trait = traits[slug]
        trait && (trait.origin_value == ancestry || Array(trait.info['ancestries']).include?(ancestry))
      end
    end

    def saved_cost
      saved.values.flatten.sum { |slug| traits[slug]&.info&.fetch('price', 0).to_i }
    end

    def prices
      @prices ||= @selection.values.flatten.map { |slug| traits.fetch(slug).info.fetch('price', 0).to_i }
    end
  end
end
