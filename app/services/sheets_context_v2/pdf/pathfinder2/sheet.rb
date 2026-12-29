# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Pathfinder2
      class Sheet
        include TranslateHelper

        SAVE_ABILITIES = { 'fortitude' => 'con', 'reflex' => 'dex', 'will' => 'wis' }.freeze

        def initialize(character)
          @character = character
          @data = character.data
          @stats = character.decorator
        end

        def system = 'Pathfinder 2e'

        def identity
          {
            name: character.name, level: data.level, avatar: character.avatar,
            details: [character.class_name, character.subclass_name, character.race_name, character.background_name]
              .compact_blank.join('   /   ')
          }
        end

        def abilities
          ::Pathfinder2::Character.abilities.map do |key, entry|
            {
              label: translate(entry['name']), value: signed(stats.modified_abilities[key]),
              primary: key == data.main_ability
            }
          end
        end

        def metrics
          [
            { label: label(:ac), value: stats.armor_class },
            { label: label(:perception), value: signed(stats.perception), rank: rank(data.perception) },
            { label: label(:class_dc), value: stats.class_dc, rank: rank(data.class_dc) },
            { label: label(:speed), value: stats.speed, hint: label(:feet) }
          ]
        end

        def saves
          ::Pathfinder2::Character.saving_throws.map do |key, entry|
            check(translate(entry['name']), SAVE_ABILITIES[key], data.saving_throws[key], stats.saving_throws_value[key])
          end
        end

        def skill_count
          stats.skills.size
        end

        def skills(limit: skill_count)
          # The decorator returns core skills before custom Lore entries.
          stats.skills.first(limit).sort_by { |skill| skill[:name].to_s.downcase.tr('ёáéíóúü', 'еaeiouu') }.map do |skill|
            check(skill[:name], skill[:ability], skill[:level], skill[:total_modifier])
          end
        end

        def resources
          health = stats.health
          [
            [label(:hp), health['current'], health['max']],
            [label(:temp), health['temp']],
            [label(:hero), data.hero_points, 3],
            [label(:dying), data.dying_condition_value, stats.max_dying],
            spells.focus
          ].compact
        end

        def attacks
          stats.attacks.compact.map do |item|
            bonus = item[:damage_bonus].to_i
            {
              name: item[:name], ready: item[:ready_to_use], bonus: signed(item[:attack_bonus]),
              damage: "#{item[:damage]}#{signed(bonus) unless bonus.zero?}",
              range: item[:distance] ? "#{item[:distance]} #{label(:feet)}" : '—',
              details: attack_details(item)
            }
          end
        end

        def details
          [
            [label(:defenses), defenses],
            [label(:movement), stats.speeds.map { |key, value| "#{label(key)} #{value} #{label(:feet)}" }.join(', ')],
            [label(:languages), languages],
            [label(:money), loose_coins]
          ].filter_map { |title, value| [title, value] if value.present? }
        end

        def feats
          @feats ||= Feats.new(character, stats.features)
        end

        def equipment
          @equipment ||= Equipment.new(character, capacity: stats.load)
        end

        def spells
          @spells ||= Spells.new(character, stats)
        end

        private

        attr_reader :character, :data, :stats

        def label(key)
          I18n.t(key, scope: 'services.sheets_context_v2.pathfinder2')
        end

        def signed(value)
          value.positive? ? "+#{value}" : value.to_s
        end

        def loose_coins
          return unless data.money.to_i.positive? && equipment.rows.empty?

          equipment.coins.map { |coin| "#{coin[:label]} #{coin[:value]}" }.join(' · ')
        end

        def rank(level)
          level.to_i if level.to_i.between?(1, 4)
        end

        def attack_details(item)
          tags = item[:tags].values
          tags.unshift("#{label(:thrown)} #{signed(item[:thrown_attack_bonus])}") if item[:thrown_attack_bonus]
          tags.join(' · ')
        end

        def check(name, ability, level, total)
          short = translate(::Pathfinder2::Character.abilities.dig(ability, 'shortName'))
          [name, short, rank(level), signed(total)]
        end

        def defenses
          stats.total_damage_reduction.flat_map do |type, effects|
            damage = I18n.t(type, scope: 'services.sheets_context_v2.pathfinder2.damage_types', default: type)
            effects.map do |kind, amount|
              [label(kind), damage, (amount unless kind == 'immune')].compact.join(' ')
            end
          end.join(', ')
        end

        def languages
          data.languages.map { |key| translate(::Pathfinder2::Character.languages.dig(key, 'name')) || key }.join(', ')
        end
      end
    end
  end
end
