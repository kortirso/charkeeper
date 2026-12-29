# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Fate
      class Template < Document
        private

        def identity_header(identity, system)
          super(identity, system, reserved: 184)
          region(bounds.width - 174, 0, 174, 56) do
            grid([[:points, identity[:points]], [:refresh, identity[:refresh]]], 0, 56) do |key, value|
              points(key, value)
            end
          end
        end

        def points(key, value)
          stroke_color LINE
          stroke_rounded_rectangle [0, bounds.top], bounds.width, 56, 4
          box(0, 0, bounds.width, 56, TINT) if key == :refresh
          cell(label("fate.#{key}"), 3, 5, bounds.width - 6, 14, size: 8, color: MUTED, align: :center)
          color = key == :points ? 'C2C2C2' : INK
          cell(value, 0, 18, bounds.width, 32, size: 20, color: color, align: :center)
        end

        def overview(sheet)
          profile(sheet)
          region(0, 339, 195, 155) { stress(sheet.stress) }
          region(213, 339, bounds.width - 213, 155) { consequences(sheet.consequences) }
          region(0, 518, bounds.width, 225) { stunts(sheet.stunts) }
        end

        def profile(sheet)
          region(0, 74, 248, 242) { aspects(sheet.aspects) }
          region(266, 74, bounds.width - 266, 242) { skills(sheet) }
        end

        def aspects(rows)
          heading(label('fate.aspects'))
          rows.each_with_index do |(title, value), index|
            top = 22 + (44 * index)
            cell(title, 0, top, bounds.width, 13, size: 8, color: ACCENT)
            paragraph(value, 0, top + 12, 29)
            rule(top + 44)
          end
        end

        def paragraph(text, left, top, height)
          return if text.blank?

          fill_color INK
          font('Noto', style: :bold) do
            text_box text.squish, at: [left, bounds.top - top], width: bounds.width - left, height: height,
                                  size: 10, valign: :center, overflow: :shrink_to_fit, min_font_size: MIN_SIZE
          end
        end

        def skills(sheet)
          heading(label(sheet.approaches? ? 'fate.approaches' : 'skills'))
          rows = sheet.skills
          height = 220.0 / rows.size
          height = [height, 55].min if sheet.approaches?
          rows.each_with_index do |(bonus, names), index|
            top = 22 + (height * index)
            badge(bonus, top, height)
            paragraph(names, 42, top + 1, height - 2)
            rule(top + height)
          end
        end

        def badge(value, top, height)
          box(0, top + ((height - 20) / 2), 32, 20, TINT)
          cell(value, 0, top, 32, height, size: 11, color: ACCENT, align: :center)
        end

        def stress(rows)
          heading(label('fate.stress'))
          rows.each_with_index do |(title, boxes), index|
            top = 29 + (index * 68)
            cell(title, 0, top, bounds.width, 16, size: 9, color: MUTED)
            boxes.each_with_index do |(value, marked), position|
              left = position * 33
              mark_box(left, top + 22, 26, marked)
              cell(value, left, top + 22, 26, 26, size: 10, align: :center)
            end
          end
        end

        def consequences(rows)
          heading(label('fate.consequences'))
          rows.each_with_index do |(cost, title, value), index|
            top = 20 + (45 * index)
            badge(cost, top, 45)
            cell(title, 42, top + 3, bounds.width - 42, 13, size: 8, color: ACCENT)
            paragraph(value, 42, top + 15, 28)
            rule(top + 45)
          end
        end

        def supplements(name, system, sheet)
          feats_page(name, system, sheet.stunts) if @separate_stunts
          feats_page(name, system, sheet.feats)
        end

        def stunts(collection)
          heading(label('fate.stunts'))
          return if collection.empty?

          rows = collection.rows(FEAT_LIMIT)
          available = bounds.height - 25
          layout = text_layout(rows, bounds.width, available)
          @separate_stunts = collection.size > FEAT_LIMIT || layout.truncated? || layout.used_height > available
          return stunt_index(rows, collection.size) if @separate_stunts

          draw_stunts(rows, layout)
        end

        def draw_stunts(rows, layout)
          gap = [(bounds.height - 25 - layout.used_height) / rows.size, 14].min
          top = 25
          rows.each do |row|
            height = layout.height(row) + gap
            region(0, top, bounds.width, height) { feat_block(row) }
            top += height
          end
        end

        def stunt_index(rows, total)
          cell(label('fate.continued'), 100, 0, bounds.width - 100, 17, color: MUTED, align: :right)
          stunt_titles(rows)
          cell(label(:more, count: total - rows.size), 0, 195, bounds.width, 17, align: :right) if total > rows.size
        end

        def stunt_titles(rows)
          width = (bounds.width - 18) / 2
          rows.each_with_index do |row, index|
            column, line = index.divmod(11)
            cell(row[:title], column * (width + 18), 25 + (line * 17), width, 17, size: 9)
          end
        end
      end
    end
  end
end
