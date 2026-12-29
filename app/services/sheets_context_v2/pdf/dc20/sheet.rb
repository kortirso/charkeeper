# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Dc20
      class Sheet
        include Formatting
        include Combat
        include Details

        PASSIVE_SKILLS = %w[awareness insight investigation stealth].freeze

        def initialize(character)
          @character = character
          @data = character.data
          @stats = character.decorator
        end

        def system = 'DC20'

        def identity
          ancestries = Array(data.ancestries).map { |key| catalog('ancestries', key) }
          details = [catalog('classes', data.main_class), subclass, *ancestries, form].compact_blank.join('   /   ')
          { name: character.name, level: data.level, avatar: character.avatar, details: details }
        end

        def abilities
          ::Dc20::Character.abilities.map do |key, entry|
            {
              label: translate(entry['name']), value: signed(stats.modified_abilities[key]),
              save: signed(stats.attribute_saves[key])
            }
          end
        end

        def prime
          { label: label(:prime), value: signed(stats.modified_abilities['prime']), primary: true }
        end

        def mastery
          { label: label(:mastery), value: signed(stats.combat_mastery) }
        end

        def skills = checks(stats.skills)

        def trades(limit:)
          checks(stats.trades.first(limit))
        end

        def trade_count = stats.trades.size

        def passive
          stats.skills.filter_map do |skill|
            [skill[:name], 10 + skill[:modifier]] if PASSIVE_SKILLS.include?(skill[:slug])
          end
        end

        def feats = Feats.new(character, stats.features)

        def equipment
          @equipment ||= Equipment.new(character)
        end

        def spells = Spells.new(character, stats)

        private

        attr_reader :character, :data, :stats

        def subclass
          names = ::Dc20::Character.class_info(data.main_class)&.dig('subclasses', data.subclass, 'name')
          translate(names) || data.subclass
        end

        def form
          stats.wild_forms[data.wild_form] if data.wild_form && stats.wild_forms.is_a?(Hash)
        end

        def short_ability(key)
          return label(:prime).first(4) if key == 'prime'

          catalog('abilities', key).to_s.first(3)
        end

        def checks(items)
          items.sort_by { |item| item[:name].downcase.tr('ёáéíóúü', 'еaeiouu') }.map do |item|
            rank = item[:level] + item[:temporary_rank].to_i
            [item[:name], short_ability(item[:ability]), rank.positive? ? rank : nil, signed(item[:modifier])]
          end
        end
      end
    end
  end
end
