# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Cosmere
      module Story
        LINE = 11
        GAP = 18

        private

        def story_columns(columns)
          width = (bounds.width - GAP) / 2
          measured = nil
          font('Noto', style: :bold) do
            measured = columns.map do |column|
              column.filter_map do |title, values|
                rows = values.compact_blank.map { |text| description_lines(text.squish, width - 8) }
                next if rows.empty?

                { title: title, rows: rows, height: 31 + rows.sum { |lines| row_height(lines) } }
              end
            end
          end
          measured
        end

        def row_height(lines)
          (lines.size * LINE) + 8
        end

        def draw_story(top)
          width = (bounds.width - GAP) / 2
          @story.each_with_index do |column, index|
            next if column.empty?

            region(index * (width + GAP), top, width, bounds.height - top - 26) do
              story_column(column)
            end
          end
        end

        def story_column(sections)
          top = 0
          sections.each do |section|
            heading(section[:title], top)
            rule(top + 20, Document::ACCENT)
            top = story_rows(section[:rows], top + 21) + 10
          end
        end

        def story_text(lines, top)
          lines.each_with_index do |line, index|
            cell(line, 4, top + 4 + (index * LINE), bounds.width - 8, LINE, size: 7.5)
          end
        end

        def story_rows(rows, top)
          rows.each_with_index do |lines, index|
            if top + row_height(lines) > bounds.height - (index == rows.size - 1 ? 0 : 14)
              cell(label(:more, count: rows.size - index), 0, top, bounds.width, 14, align: :right)
              break
            end

            story_text(lines, top)
            top += row_height(lines)
            rule(top)
          end
          top
        end
      end
    end
  end
end
