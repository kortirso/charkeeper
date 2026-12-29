# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Pathfinder2
      class Spell
        include TranslateHelper

        attr_reader :source

        def initialize(spell, source, entry: nil, innate: nil)
          @spell = spell
          @source = source
          @entry = entry
          @innate = innate
          @info = spell[:info] || {}
          @kind = innate ? 'innate' : entry.kind
          @value = entry&.value || {}
        end

        def id
          spell[:id]
        end

        def title
          localized(spell[:title]).to_s
        end

        def rank
          info['level'].to_i
        end

        def focus?
          kind == 'focus'
        end

        def ready?
          return true unless ordinary?
          return true if kind == 'additional' && !source.full_casting?

          return selected.any? if value.keys.any? { |key| key.match?(/\A\d+\z/) }

          entry.ready_to_use
        end

        def spent(level)
          return 0 unless ordinary?

          value.dig(level, 'used_count').to_i.clamp(0, selected[level].to_i)
        end

        def row(show_source)
          {
            name: title, rank: focus? ? label(:focus) : rank, cost: cost, range: measure(info['range']),
            target: target, duration: measure(info['duration']), defense: defense,
            details: details(show_source), marks: focus? || rank.zero? ? 0 : 4
          }
        end

        private

        attr_reader :spell, :entry, :info, :kind, :value, :innate

        def ordinary?
          !focus? && kind != 'innate'
        end

        def selected
          @selected ||= value.each_with_object({}) do |(level, data), result|
            next unless level.match?(/\A\d+\z/) && data.is_a?(Hash) && data['selected_count'].to_i.positive?

            result[level] = data['selected_count'].to_i
          end
        end

        def label(key, **params)
          I18n.t(key, scope: 'services.sheets_context_v2.spell_sheet', **params)
        end

        def localized(text)
          text.is_a?(Hash) ? translate(text) : text
        end

        def cost
          price = spell[:price] || {}
          actions = label(:actions, count: price['a']) if price['a']
          reaction = label(:reaction) if price.key?('r')
          [actions, reaction, measure(info['time'])].compact_blank.join(' / ')
        end

        def measure(raw)
          text = localized(raw).to_s.strip
          return if text.blank? || text == 'none'

          units = label(:units)
          amount, unit = text.split(',', 2)
          return "#{amount} #{units[unit.strip.to_sym]}" if unit && units.key?(unit.strip.to_sym)

          units.fetch(text.to_sym, text)
        end

        def defense
          raw = localized(info['defense'])
          return if raw.blank? || raw == 'none'

          label(:defenses).fetch(raw.to_sym, raw)
        end

        def target
          [measure(info['target']), measure(info['area'])].compact_blank.join(' · ')
        end

        def details(show_source)
          [
            (source.name if show_source), type_label, (label(:signature) if value['signature']),
            (label(:sustained) if info['sustained']), innate_stats, repertoire, traditions,
            components, entry&.notes, traits
          ].compact_blank.join(' · ').presence
        end

        def components
          Array(localized(info['components'])).join(', ')
        end

        def type_label
          label(kind) if %w[innate additional].include?(kind)
        end

        def repertoire
          return unless ordinary? && selected.keys.any? { |key| key.to_i != rank }

          label(:ranks, value: selected.keys.map(&:to_i).sort.join(', '))
        end

        def innate_stats
          return unless kind == 'innate'

          attack = innate&.fetch(:spell_attack, nil) || source.innate_attack
          stats = label(:innate_stats, attack: '%+d' % attack, dc: innate&.fetch(:spell_dc, nil) || (10 + attack))
          limit = innate&.fetch(:limit, nil).to_i
          limit.positive? ? "#{stats} · ×#{limit}" : stats
        end

        def traditions
          lists = Array(spell[:origin_value]).flat_map { |list| list.split(',') }
          lists.filter_map do |key|
            name = translate(::Pathfinder2::Character.config.dig('spellLists', key.strip, 'name'))
            name unless name == source.tradition
          end.join(', ')
        end

        def traits
          tags = Array(spell[:origin_values])
          return tags.join(', ') if innate

          tags.map { |key| I18n.t(key, scope: 'tags.pathfinder.general', default: key) }.join(', ')
        end
      end
    end
  end
end
