# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Dnd
      class Sheet
        include Formatting
        include Combat
        include Details

        PASSIVE_SKILLS = %w[perception investigation insight].freeze

        def initialize(character)
          @character = character
          @data = character.data
          @stats = character.decorator
        end

        def system
          classic? ? 'D&D 5e' : 'D&D 2024'
        end

        def identity
          details = [*classes, *heritage].compact_blank.join('   /   ')
          { name: character.name, level: data.level, avatar: character.avatar, details: details }
        end

        def abilities
          ::Dnd2024::Character.abilities.map do |key, entry|
            {
              label: translate(entry['name']), value: signed(stats.modifiers[key]),
              save: signed(stats.save_dc[key]), trained: stats.class_save_dc.include?(key)
            }
          end
        end

        def skills
          stats.skills.map do |skill|
            name = translate(::Dnd2024::Character.skills.dig(skill[:slug], 'name'))
            rank = skill.fetch(:level, 1) if skill[:selected]
            [name, ability(skill[:ability]), rank, signed(skill[:modifier])]
          end.sort_by { |row| row.first.downcase.tr('ёáéíóúü', 'еaeiouu') }
        end

        def passive
          stats.skills.filter_map do |skill|
            next unless PASSIVE_SKILLS.include?(skill[:slug])

            [translate(::Dnd2024::Character.skills.dig(skill[:slug], 'name')), 10 + skill[:modifier]]
          end
        end

        def feats
          Feats.new(character, stats.features)
        end

        def equipment
          @equipment ||= Equipment.new(character, capacity: stats.load)
        end

        def spells
          Spells.new(character, stats)
        end

        private

        attr_reader :character, :data, :stats

        def classes
          names = classic? ? data.classes.keys.map { |key| class_name(key) } : character.class_names
          names.zip(data.classes).map do |name, (key, level)|
            [name, (level if names.many?), subclass_name(key, name)].compact.join(' ')
          end
        end

        def subclass_name(key, name)
          subclass = data.subclasses.to_h[key]
          return unless subclass
          return character.subclass_names.dig(name, :subclass) unless classic?

          translate(character.class.subclass_info(key, subclass)&.dig('name'))
        end

        def heritage
          return [character.species_name, character.legacy_name, character.background_name] unless classic?

          classic_heritage
        end

        def classic_heritage
          race = character.class.race_info(data.race)
          subrace = character.class.subrace_info(data.race, data.subrace)
          [translate(race&.dig('name')), translate(subrace&.dig('name'))]
        end
      end
    end
  end
end
