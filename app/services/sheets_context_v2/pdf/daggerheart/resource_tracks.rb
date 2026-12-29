# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Daggerheart
      module ResourceTracks
        PENCIL = 'C2C2C2'

        private

        def resource_tracks(tracks)
          heading(label(:resources))
          rule(22, Document::ACCENT)
          tracks.each_with_index do |(title, marked, maximum, slots), index|
            top = 22 + (index * 34)
            cell(title, 0, top, 62, 34)
            marks(slots, top)
            cell(marked, bounds.width - 42, top, 16, 34, size: 11, color: PENCIL, align: :right)
            cell("/ #{maximum}", bounds.width - 23, top, 23, 34, size: 9)
            rule(top + 34)
          end
        end

        def marks(slots, top)
          columns = slots.size == 12 ? 6 : 8
          size, offset = slots.size <= 8 ? [14, 10] : [12, 3.5]
          slots.each_with_index do |state, index|
            row, column = index.divmod(columns)
            draw_mark(65 + (18 * column), top + offset + (15 * row), size, state)
          end
        end

        def draw_mark(left, top, size, state)
          return box(left, top, size, size, 'E1E1E1', 2) if state == :inactive

          stroke_color Document::MUTED
          stroke_rounded_rectangle [left, bounds.top - top], size, size, 2
          return if state == :empty

          save_graphics_state do
            stroke_color PENCIL if state == :marked
            line_width 1
            cross(left, bounds.top - top, size)
          end
        end

        def cross(left, top, size)
          stroke_line [left + 2, top - 2], [left + size - 2, top - size + 2]
          stroke_line [left + 2, top - size + 2], [left + size - 2, top - 2]
        end
      end
    end
  end
end
