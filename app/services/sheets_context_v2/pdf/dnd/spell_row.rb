# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Dnd
      class SpellRow
        include Formatting

        CANTRIP_LEVELS = [5, 11, 17].freeze

        def initialize(spell, level, caster, notes)
          @spell = spell
          @level = level
          @caster = caster
          @notes = notes.to_s.squish.presence
          @info = spell.is_a?(::Dnd5::Spell) ? spell.data.attributes : spell.info
        end

        def row(source, show_source)
          rank = info['level'].to_i
          common = { rank: rank, marks: rank.zero? ? 0 : 4 }
          if spell.is_a?(::Dnd5::Spell)
            common.merge(name: translate(spell.name), school: school, source: source, attack: signed(caster[:attack_bonus]),
                         dc: caster[:save_dc], details: details([]))
          else
            common.merge(modern_row(show_source ? source : nil))
          end
        end

        private

        attr_reader :spell, :level, :caster, :notes, :info

        def modern_row(source)
          {
            name: translate(spell.title), cost: measure('time', :actions), range: measure('range', :ranges),
            target: components, duration: measure('duration', :durations), defense: defense,
            details: details([source, school, *flags, area, *effects])
          }
        end

        def school
          key = info['school']
          I18n.t(key, scope: 'services.sheets_context_v2.dnd', default: key) if key.present?
        end

        def details(parts)
          parts << I18n.t('services.sheets_context_v2.dnd.per_day', count: caster[:limit]) if caster[:limit]
          parts << "#{label(:level)} #{caster[:level]}" if caster[:level]
          parts << notes
          parts.compact_blank.join(' · ').presence
        end

        def term(group, key)
          I18n.t(key, scope: "services.sheets_context.dnd.#{group}", default: key)
        end

        def measure(key, group)
          value = info[key]
          return if value.blank?

          parts = value.split(',')
          unit = parts.pop
          [*parts, term(group, unit)].join(' ')
        end

        def components
          info['components'].to_s.split(',').map { |key| term(:components, key) }.join('/')
        end

        def defense
          attack = signed(caster[:attack_bonus]) if info['hit']
          save = [ability(info['dc']), caster[:save_dc]].compact.join(' ') if info['dc']
          [attack, save].compact_blank.join(' / ')
        end

        def flags
          %w[concentration ritual].filter_map { |key| term(:spells, key) if info[key] }
        end

        def area
          return if info['area'].blank?

          shape, *sizes = info['area'].split(',')
          "#{term(:areas, shape)} #{sizes.join(' × ')} #{label(:feet)}"
        end

        def effects
          Array(info['effects']).map do |effect|
            type, *values = effect.split(',')
            dice = values.last
            if dice && info['damage_up']
              count = 1 + CANTRIP_LEVELS.count { |threshold| level >= threshold }
              dice = dice.sub(/\b1d(?=\d)/, "#{count}d")
            end
            [term(:effects, type), dice].compact.join(' ')
          end
        end
      end
    end
  end
end
