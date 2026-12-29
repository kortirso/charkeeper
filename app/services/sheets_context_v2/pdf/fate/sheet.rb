# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Fate
      class Sheet < BaseSheet
        def system = 'Fate'

        def identity
          { name: character.name, avatar: character.avatar, points: data.fate_points, refresh: stats.refresh_points }
        end

        def aspects
          %w[concept trouble a b c].map.with_index do |key, index|
            title = index < 2 ? label(key) : "#{label(:aspect)} #{index - 1}"
            [title, data.aspects[key]]
          end
        end

        def approaches? = data.skills_system == 'approaches'

        def skills
          entries = approaches? ? stats.approaches : stats.skills
          entries.group_by { |item| item[:level] }.sort.reverse.map do |level, items|
            [signed(level), items.pluck(:name).join('   ·   ')]
          end
        end

        def stress
          stats.max_stress.map do |key, count|
            mask = data.selected_stress[key.to_s].to_i
            boxes = Array.new(count) { |index| [data.stress_system == 'core' ? index + 1 : 1, mask[index] == 1] }
            [label(key), boxes]
          end
        end

        def consequences
          %w[mild moderate severe].map.with_index do |key, index|
            [(index + 1) * 2, label(key), data.consequences[key]]
          end
        end

        def stunts = Stunts.new(stats, approaches?)

        def feats = ResourceFeats.new(character, stats.features)
      end
    end
  end
end
