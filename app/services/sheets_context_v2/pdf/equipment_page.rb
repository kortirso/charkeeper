# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module EquipmentPage
      TABLE_TOP = 44
      COLUMN_GAP = 18
      VALUE_WIDTHS = [34, 30, 28].freeze

      private

      def equipment_page(name, system, equipment)
        return if equipment.rows.empty?

        start_new_page
        compact_stats(equipment.summary.map { |item| item.values_at(:label, :value) }, 0, 34)
        bottom = inventory_table(equipment.rows)
        footer(name, system)
        bottom
      end

      def inventory_table(rows)
        layout = EquipmentLayout.new(rows, bounds.height - TABLE_TOP - 42)
        bottom = draw_inventory_groups(layout)
        return bottom if layout.shown == rows.size

        message = label(:shown, shown: layout.shown, total: rows.size)
        cell(message, 0, bounds.height - 39, bounds.width, 14, size: 7, align: :right)
        bounds.height
      end

      def draw_inventory_groups(layout)
        top = TABLE_TOP
        layout.groups.each do |group|
          region(0, top, bounds.width, group[:height]) { inventory_group(group, layout) }
          top += group[:height] + EquipmentLayout::GROUP_GAP
        end
        top
      end

      def inventory_group(group, layout)
        heading(group[:location], size: 9.5)
        rule(EquipmentLayout::HEADER_HEIGHT, Document::ACCENT)
        width = (bounds.width - COLUMN_GAP) / 2
        group[:columns].each_with_index do |column, index|
          region(index * (width + COLUMN_GAP), 0, width, group[:height]) do
            inventory_column(column, layout)
          end
        end
      end

      def inventory_value = :weight

      def inventory_fields = [:charges, inventory_value, :quantity].compact

      def inventory_column(rows, layout)
        sizes = inventory_value ? VALUE_WIDTHS : [34, 28]
        widths = [bounds.width - sizes.sum, *sizes]
        titles = [nil, *inventory_fields.map { |key| label(key) }]
        table_row(titles, widths, 0, 16, header: true, size: 6.75, padding: 2)
        top = EquipmentLayout::HEADER_HEIGHT
        rows.each do |row|
          inventory_row(row, widths, top, layout.row_height)
          top += layout.height_of(row)
          rule(top)
        end
      end

      def inventory_row(row, widths, top, height)
        values = row.values_at(:name, *inventory_fields)
        table_row(values, widths, top, height, size: 7.75, padding: 2)
        return unless row[:notes]

        cell(row[:notes], 2, top + height - 4, bounds.width - 4, 11,
             size: 6.5, color: Document::MUTED)
      end
    end
  end
end
