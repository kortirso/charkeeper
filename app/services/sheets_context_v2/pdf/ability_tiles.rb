# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module AbilityTiles
      private

      def ability_tile(item)
        width = bounds.width
        stat_background(width, 60, item[:primary])
        cell(item[:label], 2, 3, width - 4, 15, size: 9, align: :center)
        half = width / 2
        box(half, 23, 0.6, 28, Document::LINE, 0)
        ability_value(0, half, :modifier, item[:value], Document::INK)
        ability_value(half, half, :save, item[:save], Document::ACCENT, size: item.fetch(:save_size, 15))
        chevrons(1, width - 9, 10) if item[:trained]
      end

      def ability_value(left, width, title, value, color, size: 15)
        cell(label(title), left, 18, width, 11, size: 7, color: Document::MUTED, align: :center)
        cell(value, left, 28, width, 27, size: size, color: color, align: :center)
      end
    end
  end
end
