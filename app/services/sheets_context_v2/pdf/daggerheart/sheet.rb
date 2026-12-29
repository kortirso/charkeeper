# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Daggerheart
      class Sheet
        include Formatting
        include Combat

        def initialize(character)
          @character = character
          @data = character.data
          @stats = character.decorator
        end

        def system = 'Daggerheart'

        def identity
          classes = character.subclass_names.map { |name, subclass| "#{name} (#{subclass})" }
          community = character.community_name if data.community.present?
          details = [*classes, character.ancestry_name, community].compact_blank.join('   /   ')
          { name: character.name, level: data.level, avatar: character.avatar, details: details }
        end

        def traits
          ::Daggerheart::Character.traits.keys.map do |key|
            { label: trait_name(key), value: signed(stats.modified_traits[key]), primary: key == stats.spellcast_traits.first }
          end
        end

        def experiences
          data.experience.sort_by { |item| -item['exp_level'].to_i }.map do |item|
            [item['exp_name'], signed(item['exp_level'].to_i)]
          end
        end

        def details
          [
            [label(:domains), selected_domains.map { |key| domains[key] || key }.join(' · ')],
            spellcast_row, [label(:advantage), stats.advantage_dice], [label(:disadvantage), stats.disadvantage_dice],
            *optional_details
          ].compact
        end

        def resources
          stats.resources.map { |item| item.values_at(:custom_resources_name, :value, :custom_resources_max_value) }
        end

        def feats
          Feats.new(character, stats.features.reject { |feature| feature[:origin] == 'domain_card' })
        end

        def equipment
          @equipment ||= Equipment.new(character)
        end

        def cards
          @cards ||= Cards.new(character, stats.domain_cards, domains, selected_domains)
        end

        def card_stats
          [
            [label(:cards), "#{cards.size} / #{stats.domain_cards_max}"],
            [label(:loadout), "#{cards.ready_count} / #{stats.loadout}"],
            [label(:vault), cards.size - cards.ready_count], spellcast_row
          ].compact
        end

        private

        attr_reader :character, :data, :stats

        def selected_domains
          @selected_domains ||= data.main_class ? character.selected_domains : []
        end

        def domains
          @domains ||= ::Daggerheart::Character.domains.merge(stats.homebrew_domains.to_h).transform_values do |domain|
            translate(domain['name'])
          end
        end

        def optional_details
          rows = []
          rows << [label(:rally), "d#{data.rally_dice}"] if data.rally_dice
          rows << [label(:scars), stats.scarred_hope] if stats.scarred_hope.positive?
          rows << [label(:money), data.money] if money_only?
          rows
        end

        def money_only?
          data.money.to_i.positive? && equipment.rows.empty?
        end

        def spellcast_row
          trait = stats.spellcast_traits.first
          return unless trait

          [label(:spellcast), "#{trait_name(trait)} #{signed(stats.modified_traits[trait] + stats.spell_bonus)}"]
        end
      end
    end
  end
end
