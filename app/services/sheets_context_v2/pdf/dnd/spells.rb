# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Dnd
      class Spells
        include Formatting

        def initialize(character, stats)
          @character = character
          @stats = stats
        end

        def empty?
          rows.empty? && slots.none? { |slot| slot[:spent].positive? }
        end

        def rows
          @rows ||= spells.map { |spell, entry| row(spell, entry) }.sort_by do |item|
            [item[:rank], item[:name].to_s.downcase.tr('ёáéíóúü', 'еaeiouu')]
          end
        end

        def summaries
          result = casters.map do |key, caster|
            { name: class_name(key), fields: fields(caster), slots: [] }
          end
          result << { name: label(:innate), fields: [], slots: [] } if result.empty? && slots.any?
          result.first[:slots] = slots if result.any?
          result
        end

        private

        attr_reader :character, :stats

        def casters
          @casters ||= stats.spell_classes.stringify_keys.select { |_, info| info[:save_dc] || info[:attack_bonus] }
        end

        def fields(caster)
          { attack: signed(caster[:attack_bonus]), dc: caster[:save_dc] }.compact.map do |key, value|
            [I18n.t(key, scope: 'services.sheets_context_v2.spell_sheet'), value]
          end
        end

        def slots
          @slots ||= stats.spells_slots.to_h.filter_map do |rank, maximum|
            next unless maximum.positive?

            spent = character.data.spent_spell_slots[rank.to_s].to_i.clamp(0, maximum)
            { rank: rank.to_i, maximum: maximum, spent: spent }
          end.sort_by { |slot| slot[:rank] }
        end

        def spells
          prepared = prepared_spells
          static = classic? ? ::Dnd5::Spell : ::Dnd2024::Feat.where(origin: 6)
          extra = static.where(slug: stats.static_spells.keys).where.not(id: prepared.map { |spell, _| spell.id })
          prepared + extra.map { |spell| [spell, nil] }
        end

        def prepared_spells
          if classic?
            character.spells.includes(:spell).where('character_spells.data @> ?', { ready_to_use: true }.to_json)
              .map { |entry| [entry.spell, entry] }
          else
            character.feats.includes(:feat).where(feats: { origin: 6 }, ready_to_use: true)
              .map { |entry| [entry.feat, entry] }
          end
        end

        def row(spell, entry)
          options = (classic? ? entry&.data : entry&.value).to_h
          key = options['prepared_by']
          caster = casting_stats(spell, options)
          source = casters.key?(key) ? class_name(key) : label(:innate)
          SpellRow.new(spell, stats.level, caster, entry&.notes).row(source, casters.keys != [key])
        end

        def casting_stats(spell, options)
          static = stats.static_spells[spell.slug]
          return static.symbolize_keys if static

          modifier = stats.modifiers[options['spell_ability']]
          return casters[options['prepared_by']] || {} unless modifier

          attack = stats.proficiency_bonus + modifier
          { attack_bonus: attack, save_dc: 8 + attack }
        end
      end
    end
  end
end
