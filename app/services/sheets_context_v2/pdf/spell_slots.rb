# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module SpellSlots
      SLOT_COLUMNS = 3
      SLOT_HEIGHT = 14
      TRACK_WIDTH = 62

      private

      def slot_rows(slots)
        (slots.size.to_f / SLOT_COLUMNS).ceil
      end

      def spell_pool(slots)
        spell_pool_header
        rows = slot_rows(slots)
        height = rows * SLOT_HEIGHT
        top = 17 + ((bounds.height - 17 - height) / 2)
        grid(slots.each_slice(rows).to_a, top, height) do |column|
          column.each_with_index do |slot, index|
            region(0, index * SLOT_HEIGHT, bounds.width, SLOT_HEIGHT) { rank_track(slot) }
          end
        end
      end

      def spell_pool_header
        cell(spell_label(:slots), 0, 0, bounds.width / 2, 14, size: 8, color: Document::ACCENT)
        cell(spell_label(:remaining), bounds.width / 2, 0, bounds.width / 2, 14,
             size: 7, color: Document::MUTED, align: :right)
      end

      def rank_track(slot)
        maximum = slot[:maximum]
        remaining = maximum - slot[:spent]
        cell(slot[:rank], 0, 0, 12, SLOT_HEIGHT, size: 8, color: Document::ACCENT, align: :center)
        cell("#{remaining} / #{maximum}", [bounds.width - 25, 16 + (maximum * 11)].min, 0, 25, SLOT_HEIGHT,
             size: 7, color: Document::MUTED, align: :right)
        rank_marks(slot, bounds.width - 40)
      end

      def rank_marks(slot, width)
        step = [width / slot[:maximum], 11].min
        stroke_color Document::MUTED
        return stroke_horizontal_line(14, 14 + width, at: 4) if step < 6

        slot[:maximum].times do |index|
          left = 14 + (index * step)
          size = step - 2
          top = (SLOT_HEIGHT + size) / 2.0
          stroke_rounded_rectangle [left, top], size, size, 1
          stroke_line [left, top - size], [left + size, top] if index < slot[:spent]
        end
      end

      def spell_marks(count, height)
        stroke_color '91A4AA'
        start = bounds.width - (TRACK_WIDTH / 2) - ((count - 1) * 6)
        count.times { |index| stroke_circle([start + (index * 12), bounds.top - (height / 2)], 4) }
      end
    end
  end
end
