# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Pathfinder2
      class Spells
        def initialize(character, stats)
          @character = character
          @stats = stats
        end

        def empty?
          entries.empty? && summaries.none? { |summary| summary[:slots].any? { |slot| slot[:spent].positive? } }
        end

        def rows
          @rows ||= begin
            primary = sources.values.first
            ordered = entries.sort_by do |entry|
              [entry.focus? ? -1 : entry.rank, entry.title.downcase.tr('ёáéíóúü', 'еaeiouu')]
            end
            ordered.map { |entry| entry.row(entry.source != primary) }
          end
        end

        def summaries
          @summaries ||= begin
            by_source = entries.group_by(&:source)
            results = sources.values.map { |source| source.summary(by_source.fetch(source, [])) }
            resource = focus
            results.first[:fields] << [resource.first, "#{resource[1]} / #{resource[2]}"] if resource
            results
          end
        end

        def focus
          maximum = focus_maximum
          return if maximum.zero?

          remaining = (maximum - character.data.spent_spell_slots['focus'].to_i).clamp(0, maximum)
          [I18n.t('services.sheets_context_v2.pathfinder2.focus'), remaining, maximum]
        end

        private

        attr_reader :character, :stats

        def focus_maximum
          focus_spells = entries.select { |entry| entry.focus? && entry.rank.positive? && entry.source.caster? }
          [3, focus_spells.map(&:id).uniq.size].min
        end

        def known
          @known ||= character.feats.includes(:feat)
                             .where(feats: { origin: 4 }, prepared_by: [nil, '', *stats.archetype_spells.keys]).to_a
        end

        def sources
          @sources ||= begin
            keys = stats.archetype_spells.keys
            keys.unshift(nil) if main_source?
            keys.index_with { |key| SpellSource.new(character, stats, key) }
          end
        end

        def main_source?
          stats.spells_info || stats.formatted_static_spells.any? || known.any? { |entry| entry.prepared_by.blank? }
        end

        def entries
          @entries ||= begin
            spells = known.map do |entry|
              source = sources.fetch(entry.prepared_by.presence)
              Spell.new(entry.feat, source, entry: entry)
            end
            spells.select(&:ready?) + innate_spells
          end
        end

        def innate_spells
          stats.formatted_static_spells.map do |entry|
            attributes = entry.with_indifferent_access
            Spell.new(attributes[:spell], sources.fetch(nil), innate: attributes)
          end
        end
      end
    end
  end
end
