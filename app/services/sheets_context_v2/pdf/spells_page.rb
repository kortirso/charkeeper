# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module SpellsPage
      include SpellSlots

      SPELL_COLUMNS = {
        rank: 28, name: 147, cost: 46, range: 52, target: 75, duration: 62, defense: 55, marks: TRACK_WIDTH
      }.freeze

      private

      def spells_page(name, system, spells)
        return if spells.empty?

        start_new_page
        top = spell_summaries(spells.summaries)
        spell_table(spells.rows, top, bounds.height - top - 28) if spells.rows.any?
        footer(name, system)
      end

      def spell_columns = SPELL_COLUMNS

      def spell_fields = spell_columns.keys - [:marks]

      def spell_label(key)
        label("spell_sheet.#{key}")
      end

      def spell_summaries(summaries)
        top = 0
        summaries.each do |summary|
          height = 17 + [30, slot_rows(summary[:slots]) * SLOT_HEIGHT].max
          region(0, top, bounds.width, height) { spell_summary(summary) }
          top += height + 9
        end
        top
      end

      def spell_summary(summary)
        slots = summary[:slots]
        pool_width = slots.size <= 2 ? 182 : 262
        width = slots.empty? ? bounds.width : bounds.width - pool_width - 14
        region(0, 0, width, bounds.height) { casting_fields(summary) }
        return if slots.empty?

        region(width + 14, 0, pool_width, bounds.height) { spell_pool(slots) }
      end

      def casting_fields(summary)
        title = summary.values_at(:name, :tradition).compact_blank.join(' · ')
        cell(title, 0, 0, bounds.width, 14, size: 9, color: Document::ACCENT)
        compact_stats(summary[:fields], 17, bounds.height - 17)
      end

      def spell_table(rows, top, available)
        spell_heading(top)
        layout = RowLayout.spells(rows, available - 17)
        if layout.extra.positive?
          spell_overflow(layout.rows.size, rows.size, top + available - layout.overflow_height)
        end
        draw_spells(layout, top + 17)
      end

      def spell_heading(top)
        spell_cells(spell_columns.keys.map { |key| spell_label(key) }, top, 17, true)
        rule(top + 17, Document::ACCENT)
      end

      def spell_overflow(shown, total, top)
        message = label(:shown, shown: shown, total: total)
        cell(message, 0, top, bounds.width, 15, size: 7, align: :right)
      end

      def draw_spells(layout, top)
        layout.rows.each do |row|
          height = layout.height_of(row)
          region(0, top, bounds.width, height) { spell_row(row, layout.height) }
          top += height
          rule(top)
        end
      end

      def spell_row(row, height)
        spell_cells(row.values_at(*spell_fields), 0, height, false)
        spell_marks(row[:marks], height) if row[:marks].to_i.positive?
        return unless row[:details]

        spell_details(row[:details], height)
      end

      def spell_details(text, height)
        left = spell_columns.fetch(:rank, 0) + 2
        cell(text, left, height - 3, bounds.width - left - spell_columns.fetch(:marks, 0) - 3, 10,
             size: 6.5, color: Document::MUTED)
      end

      def spell_cells(values, top, height, header)
        x = 0
        values.each_with_index do |value, index|
          width = spell_columns.values[index]
          cell(value, x + 2, top, width - 4, height,
               size: header ? 7 : 7.75, color: header ? Document::MUTED : Document::INK,
               align: spell_columns.keys[index] == :name ? :left : :center)
          x += width
        end
      end
    end
  end
end
