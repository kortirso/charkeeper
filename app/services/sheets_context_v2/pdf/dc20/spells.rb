# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Dc20
      class Spells
        include Formatting

        def initialize(character, stats)
          @character = character
          @stats = stats
        end

        delegate :empty?, to: :rows

        def summaries
          name = catalog('classes', stats.spell_class) || label(:magic)
          [{ name: name, fields: fields, slots: [] }]
        end

        def rows
          @rows ||= entries.map { |entry| row(entry.feat, entry.notes) }
                           .sort_by { |item| item[:name].to_s.downcase.tr('ёáéíóúü', 'еaeiouu') }
        end

        private

        attr_reader :character, :stats

        def entries
          character.feats.includes(:feat).where(feats: { origin: 7 }).reject { |entry| entry.feat.retired? }
        end

        def fields
          [
            [label(:spell), signed(stats.spell_check)], [label(:spell_attack), signed(stats.spell_attack)],
            [label(:dc), stats.save_dc], [label(:mana_limit), stats.mana_spend_limit]
          ]
        end

        def row(spell, notes)
          info = spell.info
          {
            name: translate(spell.title), school: catalog('schools', info['school']),
            source: spell.origin_value.to_s.split(',').map { |key| catalog('spell_lists', key) }.join(', '),
            cost: cost(spell.price), range: range_text(info['range']), duration: duration(info['duration']),
            details: details(spell, notes)
          }
        end

        def range_text(value)
          return distance(value) unless value.is_a?(Numeric)

          properties = stats.focus_properties
          return distance(2) if value == 1 && properties.include?('Reach')

          distance(value > 1 ? value + (10 * properties.count('Long-Ranged')) : value)
        end

        def duration(value)
          return translate(value) if value.is_a?(Hash)
          return label(:end_turn) if value == 'end_turn'
          return if value.blank?

          parts = value.split(',')
          key = parts.pop
          unit = I18n.t(key, scope: 'services.sheets_context_v2.spell_sheet.units', default: key)
          [*parts, unit].join(' ')
        end

        def teleportation_limit
          bonus = stats.spell_filter['teleportation_bonus']
          "#{label(:mana_limit)} #{stats.mana_spend_limit + bonus}" if bonus
        end

        def details(spell, notes)
          tags = Array(spell.origin_values)
          parts = tags.map { |key| I18n.t(key, scope: 'tags.dc20.spell_tags', default: key) }
          parts << label(:sustained) if spell.info['sustained']
          parts << teleportation_limit if tags.include?('teleportation')
          parts << notes.to_s.squish
          parts.compact_blank.join(' · ').presence
        end
      end
    end
  end
end
