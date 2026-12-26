# frozen_string_literal: true

module Dc20Context
  # Проверяет выбор происхождений и их черт, рассчитывает остаток очков и бонусы персонажа.
  class AncestrySelection
    TRADE_TRAITS = %w[elf_trade_expertise dwarf_trade_expertise halfling_trade_expertise gnome_trade_expertise].freeze

    def self.bonuses(counts)
      {
        attribute_points: counts.fetch('attribute_increase', 0),
        skill_points: counts.fetch('skill_increase', 0) * 2,
        trade_points: counts.values_at(*TRADE_TRAITS).compact.sum * 3
      }
    end

    def self.limit(sheet)
      sheet&.sorcerous_origins&.include?('ancestral_bloodline') ? 3 : 2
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

      current = counts.reject { |slug, _| traits.fetch(slug).retired? }
      return false unless TraitSelection.new(current, traits).valid?
      return false if prices.select(&:negative?).sum < -2

      @character ? remaining >= 0 : remaining.zero?
    end

    def remaining
      budget = @character ? @character.data.ancestry_points + saved_cost : 5
      budget - prices.sum
    end

    private

    def valid_lists?
      return false unless @selection.size.between?(1, self.class.limit(@character&.decorator(simple: true)))
      return false unless @selection.values.all? { |slugs| slugs.is_a?(Array) && slugs.present? && slugs.all?(String) }

      @selection.all? { |ancestry, slugs| available?(ancestry, slugs) }
    end

    def saved
      @saved ||= @character ? self.class.saved(@character) : {}
    end

    def saved_slugs
      @saved_slugs ||= saved.values.flatten
    end

    def counts
      @counts ||= @selection.values.flatten.tally
    end

    def traits
      @traits ||= Dc20::Feat.where(origin: 'ancestry', slug: counts.keys | saved_slugs).index_by(&:slug)
    end

    def available?(ancestry, slugs)
      return false unless Dc20::Character.ancestries.key?(ancestry)
      return false if ancestry == 'beastborn' && !saved.key?(ancestry)

      slugs.all? { |slug| available_trait?(ancestry, traits[slug]) }
    end

    def available_trait?(ancestry, trait)
      return false unless trait
      return previously_selected?(ancestry, trait.slug) if trait.retired?
      return false if @character && trait.info['price'].to_i.negative? && saved_slugs.exclude?(trait.slug)

      trait.origin_value == ancestry || Array(trait.info['ancestries']).include?(ancestry)
    end

    def previously_selected?(ancestry, slug)
      saved.fetch(ancestry, []).count(slug) >= counts.fetch(slug)
    end

    def saved_cost
      saved_slugs.sum { |slug| traits[slug]&.info&.fetch('price', 0).to_i }
    end

    def prices
      @prices ||= @selection.values.flatten.map { |slug| traits.fetch(slug).info.fetch('price', 0).to_i }
    end
  end
end
