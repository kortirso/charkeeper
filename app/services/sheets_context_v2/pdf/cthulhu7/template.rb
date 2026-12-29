# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Cthulhu7
      class Template < Document
        private

        def inventory_value = nil

        def attack_columns = %w[cthulhu7.chance damage range cthulhu7.per_round]

        def attack_fields = %i[name bonus damage range attacks]

        def attack_widths = [bounds.width - 255, 55, 75, 55, 70]

        def overview(sheet)
          profile(sheet)
          attacks = sheet.attacks
          height = (21 + (attacks.size * 21)).clamp(54, 148)
          region(0, 210, bounds.width, 520 - height) { skill_columns(sheet.skills) }
          attack_table(attacks, 742 - height, height)
        end

        def profile(sheet)
          grid(sheet.abilities, 61, 65) { |row| characteristic(*row) }
          region(0, 135, 308, 62) { resource_grid(sheet.resources, 0, 62) }
          region(318, 135, bounds.width - 318, 62) { stat_grid(sheet.metrics, 0, 62) }
        end

        def characteristic(title, value, half, fifth)
          width = bounds.width
          box(0, 0, width, bounds.height, TINT)
          cell(title, 2, 4, width - 4, 13, size: 8, color: MUTED, align: :center)
          cell(value, 0, 15, width, 29, size: 17, align: :center)
          cell("#{half}   /   #{fifth}", 0, 43, width, 15, size: 9, color: ACCENT, align: :center)
        end

        def skill_columns(rows)
          return if rows.empty?

          available = bounds.height - 21
          count = [(rows.size + 1) / 2, (available / 13).floor].min
          capacity = count * 2
          extra = rows.size > capacity ? rows.size - capacity + 1 : 0
          draw_columns(rows, count, [available / count, 21].min, extra)
        end

        def draw_columns(rows, count, height, extra)
          width = (bounds.width - 18) / 2
          rows.take(rows.size - extra).each_slice(count).with_index do |column, index|
            region(index * (width + 18), 0, width, bounds.height) do
              skills(column, height)
              more_skills(extra, height) if extra.positive? && index == 1
            end
          end
        end

        def more_skills(extra, height)
          cell(label(:more, count: extra), 0, bounds.height - height, bounds.width, height, align: :right)
        end

        def skills(rows, height)
          widths = [bounds.width - 105, 35, 35, 35]
          table_heading(label(:skills), %w[cthulhu7.full cthulhu7.half cthulhu7.fifth], widths)
          rows.each_with_index do |(name, full, half, fifth, improved), index|
            top = 21 + (height * index)
            mark_box(3, top + (height / 2) - 4, 8, improved)
            cell(name, 17, top, widths.first - 19, height, size: 8.5)
            table_row([nil, full, half, fifth], widths, top, height)
            rule(top + height)
          end
        end

        def supplements(name, system, sheet)
          feats_page(name, system, sheet.feats)
          bottom = equipment_page(name, system, sheet.equipment)
          entries = sheet.biography
          return if entries.empty?

          biography(name, system, entries, bottom)
        end

        def biography(name, system, entries, bottom)
          width = entries.one? ? bounds.width : (bounds.width - 18) / 2
          columns = biography_columns(entries, width)
          top = biography_top(columns, bottom)
          columns.each_with_index do |layout, index|
            region(index * (width + 18), top, width, layout.used_height) { feat_column(layout.columns.first, layout) }
          end
          footer(name, system) if top.zero?
        end

        def biography_columns(entries, width)
          entries.each_slice((entries.size + 1) / 2).map do |rows|
            text_layout(rows, width, bounds.height - 26)
          end
        end

        def biography_top(columns, bottom)
          height = columns.map(&:used_height).max
          return bottom + 16 if bottom && bottom + 16 + height <= bounds.height - 26

          start_new_page
          0
        end
      end
    end
  end
end
