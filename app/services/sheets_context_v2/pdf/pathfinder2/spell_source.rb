# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Pathfinder2
      class SpellSource
        include TranslateHelper

        def initialize(character, stats, key)
          @character = character
          @stats = stats
          @key = key
          @info = (key ? stats.archetype_spells[key] : stats.spells_info) || {}
        end

        def caster?
          info.present?
        end

        def full_casting?
          caster? && !info['only_focus']
        end

        def prepared?
          info['prepare'] == true
        end

        def name
          return character.class_name if key.nil?

          translate(::Pathfinder2::Character.class_info(key)&.fetch('name', nil)) || key
        end

        def summary(spells)
          fields = {
            ability: ability, attack: signed(info['spell_attack']),
            dc: info['spell_dc'], cantrip: (stats.level + 1) / 2
          }
          {
            name: name, tradition: tradition, slots: slots(spells),
            fields: fields.compact_blank.map { |field, value| [label(field), value] }
          }
        end

        def slots(spells)
          slots = info['spells_slots'].to_h.filter_map do |rank, amount|
            next unless amount.to_i.positive?

            used = spent(rank.to_s, spells).clamp(0, amount.to_i)
            { rank: rank.to_i, maximum: amount.to_i, spent: used }
          end
          slots.sort_by { |slot| slot[:rank] }
        end

        def innate_attack
          stats.level + (stats.level >= 12 ? 4 : 2) + stats.modified_abilities['cha'].to_i
        end

        def tradition
          list = info['spell_list'] || character.data.spell_list
          translate(::Pathfinder2::Character.config.dig('spellLists', list, 'name')) || list
        end

        private

        attr_reader :character, :stats, :key, :info

        def label(key)
          I18n.t(key, scope: 'services.sheets_context_v2.spell_sheet')
        end

        def ability
          return unless caster?

          code = key ? ::Pathfinder2::Character.class_info(key)&.dig('main_ability_options', 0) : character.data.main_ability
          short = translate(::Pathfinder2::Character.abilities.dig(code, 'shortName'))
          [short, signed(stats.modified_abilities[code])].compact.join(' ')
        end

        def signed(number)
          return if number.nil?

          number.positive? ? "+#{number}" : number.to_s
        end

        def spent(rank, spells)
          return spells.sum { |spell| spell.spent(rank) } if prepared?

          slots = key ? character.data.spent_archetype_spell_slots[key] : character.data.spent_spell_slots
          slots.to_h[rank].to_i
        end
      end
    end
  end
end
