# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Daggerheart
      class Template < Document
        include DomainCardsPage
        include ResourceTracks

        private

        def inventory_value = :tier

        def attack_widths = [bounds.width - 232, 60, 74, 98]

        def overview(sheet)
          stat_grid(sheet.traits, 70, 56)
          defenses(sheet)
          region(0, 321, 255, 158) { experiences(sheet.experiences) }
          region(273, 321, bounds.width - 273, 158) { checks_and_dice(sheet.details) }
          top = extra_resources(sheet.resources, 497)
          attack_table(sheet.attacks, top, 743 - top)
        end

        def defenses(sheet)
          region(0, 144, 255, 158) do
            stat_grid(sheet.metrics, 0, 53)
            damage_thresholds(sheet.thresholds)
          end
          region(273, 144, bounds.width - 273, 158) { resource_tracks(sheet.tracks) }
        end

        def damage_thresholds(rows)
          heading(label('daggerheart.thresholds'), 66)
          grid(rows, 89, 69) do |title, value, wounds|
            box(0, 0, bounds.width, 69, TINT)
            cell(title, 2, 5, bounds.width - 4, 14, size: 8, color: MUTED, align: :center)
            cell(value, 2, 17, bounds.width - 4, 30, size: 15, align: :center)
            cell(wounds, 2, 47, bounds.width - 4, 15, size: 8, color: ACCENT, align: :center)
          end
        end

        def experiences(rows)
          widths = [bounds.width - 45, 45]
          table_heading(label('daggerheart.experiences'), [:modifier], widths)
          rows = limited_rows(rows, 10)
          count = [rows.size, 5].max
          height = 136.0 / count
          count.times do |index|
            table_row(rows[index] || [], widths, 21 + (index * height), height)
            rule(21 + ((index + 1) * height))
          end
        end

        def checks_and_dice(rows)
          heading(label('daggerheart.checks'))
          rule(21, ACCENT)
          height = [136.0 / rows.size, 27.2].min
          rows.each_with_index do |(title, value), index|
            top = 21 + (index * height)
            cell(title, 4, top, 95, height, size: 8, color: MUTED)
            cell(value, 103, top, bounds.width - 107, height, align: :right)
            rule(top + height)
          end
        end

        def extra_resources(rows, top)
          return top if rows.empty?

          resource_grid(limited_rows(rows, 6), top, 58)
          top + 74
        end

        def limited_rows(rows, limit)
          return rows if rows.size <= limit

          [*rows.take(limit - 1), [label(:more, count: rows.size - limit + 1)]]
        end
      end
    end
  end
end
