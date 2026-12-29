# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module FeatsPage
      FEAT_LIMIT = 21
      FEAT_GAP = 18
      DESCRIPTION_SIZE = 7.5

      private

      def feats_page(name, system, feats)
        return if feats.empty?

        start_new_page
        rows = feats.rows(FEAT_LIMIT)
        extra = feats.size - rows.size
        feat_columns(rows, bounds.height - (extra.positive? ? 43 : 26))
        feat_overflow(extra) if extra.positive?
        footer(name, system)
      end

      def feat_overflow(extra)
        cell(label(:more, count: extra), 0, bounds.height - 39, bounds.width, 14, size: 7, align: :right)
      end

      def feat_columns(rows, available)
        width = rows.one? ? bounds.width : (bounds.width - FEAT_GAP) / 2
        rows.each { |row| measure_feat(row, width) }
        layout = FeatLayout.new(rows, available)
        layout.columns.each_with_index do |column, index|
          region(index * (width + FEAT_GAP), 0, width, available) do
            feat_column(column, layout)
          end
        end
        layout.used_height
      end

      def text_layout(rows, width, height)
        rows.each { |row| measure_feat(row, width) }
        FeatLayout.new(rows, height, single_column: true)
      end

      def measure_feat(row, width)
        font('Noto', style: :bold) do
          if row[:cost].present? && width_of(row[:title].to_s, size: 7.5) + width_of(row[:cost], size: 7.5) > width - 18
            row[:details] = [row.delete(:cost), row[:details]].compact_blank.join(' · ')
          end
          row[:lines] = description_lines(row[:description], width)
        end
      end

      def description_lines(text, width)
        return [] if text.blank?

        paragraph = Prawn::Text::Box.new(
          text, document: self, width: width - 1, height: bounds.height, size: DESCRIPTION_SIZE
        )
        paragraph.render(dry_run: true)
        paragraph.text.split("\n")
      end

      def feat_column(rows, layout)
        top = 0
        rows.each do |row|
          height = layout.height(row)
          region(0, top, bounds.width, height) { feat_block(row) }
          top += height
        end
      end

      def feat_block(row)
        feat_title(row)
        top = FeatLayout::TITLE
        if row[:details].present?
          cell(row[:details], 0, top, bounds.width, 11, size: 7.25, color: Document::ACCENT)
          top += FeatLayout::LINE
        end
        feat_description(row, top)
        feat_note(row[:notes], top + (row[:line_count] * FeatLayout::LINE)) if row[:notes]
        rule(bounds.height - 3.5)
      end

      def feat_note(text, top)
        cell(label(:feat_note, text: text), 0, top, bounds.width, 11, size: 7, color: Document::MUTED)
      end

      def feat_title(row)
        cost = row[:cost]
        space = cost.present? ? width_of(cost, size: 7.25, style: :bold) + 10 : 0
        box(0, 3, 2.5, 8, Document::ACCENT, 1)
        cell(row[:title], 8, 0, bounds.width - space - 8, FeatLayout::TITLE, size: 9)
        cell(cost, bounds.width - space, 0, space, FeatLayout::TITLE, size: 7.25, color: Document::ACCENT, align: :right)
      end

      def feat_description(row, top)
        lines = row[:lines].first(row[:line_count])
        lines[-1] = shorten_line(lines.last) if lines.size < row[:lines].size
        lines.each_with_index do |line, index|
          cell(line, 0, top + (index * FeatLayout::LINE), bounds.width, 11, size: DESCRIPTION_SIZE)
        end
      end

      def shorten_line(line)
        ending = line.rindex(/[.!?]\s+(?=[[:upper:]])/)
        line = line[0..ending] if ending
        line.sub(/[.,;:]?\s*\z/, '…')
      end
    end
  end
end
