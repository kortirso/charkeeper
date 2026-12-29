# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    class Document < Prawn::Document
      include EquipmentPage
      include FeatsPage
      include SpellsPage

      INK = '172E38'
      MUTED = '4B6269'
      ACCENT = '07665E'
      LINE = 'CCD8D9'
      TINT = 'EFF5F4'
      MIN_SIZE = 7.5

      def initialize
        super(page_size: 'A4', margin: 34)
        fonts = Rails.root.join('app/assets/fonts')
        font_families.update('Noto' => {
          normal: fonts.join('NotoSans-Light.ttf').to_s,
          bold: fonts.join('NotoSans-Regular.ttf').to_s
        })
        font 'Noto'
        line_width 0.55
      end

      def render_sheet(sheet)
        identity = sheet.identity
        system = sheet.system
        name = identity[:name]
        identity_header(identity, system)
        overview(sheet)
        footer(name, system)
        supplements(name, system, sheet)
        render
      end

      private

      def supplements(name, system, sheet)
        feats_page(name, system, sheet.feats)
        equipment_page(name, system, sheet.equipment)
        additional_page(name, system, sheet)
      end

      def additional_page(name, system, sheet)
        spells_page(name, system, sheet.spells)
      end

      def combat(sheet)
        stat_grid(sheet.metrics, 0, 51)
        heading(label(:resources), 63)
        resource_grid(sheet.resources, 85, 68)
        combat_details(sheet.attacks, sheet.details)
      end

      def combat_details(attacks, details)
        row_height = attacks.size >= 7 && details.size > 6 ? 14 : 19
        available = bounds.height - 179 - (row_height * details.size)
        table_height = attack_table(attacks, 169, available)
        detail_rows(details, 179 + table_height, row_height)
      end

      def label(key, **params)
        I18n.t(key, scope: 'services.sheets_context_v2', **params)
      end

      # All components measure down from the top of their own bounding box.
      def region(left, top, width, height, &block)
        bounding_box([left, bounds.top - top], width: width, height: height, &block)
      end

      def box(left, top, width, height, color, radius=4)
        fill_color color
        fill_rounded_rectangle [left, bounds.top - top], width, height, radius
      end

      def rule(top, color=LINE)
        stroke_color color
        stroke_horizontal_line 0, bounds.width, at: bounds.top - top
      end

      def cell(value, left, top, width, height, size: 8.5, color: INK, align: :left, style: :bold)
        text = value.to_s.squish
        return if text.empty?

        font('Noto', style: style) do
          fill_color color
          actual = fitted_size(text, width, size)
          text = ellipsize(text, width, actual) if width_of(text, size: actual) > width
          text_box text, at: [left, bounds.top - top], width: width, height: height,
                         size: actual, align: align, valign: :center, single_line: true
        end
      end

      def fitted_size(text, width, size)
        length = width_of(text, size: size)
        return size if length <= width || size <= MIN_SIZE

        [size * (width - 0.5) / length, MIN_SIZE].max
      end

      def ellipsize(text, width, size)
        count = (0..text.size).bsearch { |i| width_of("#{text[0, i]}…", size: size) > width }
        prefix = text[0, count - 1]
        prefix = prefix.sub(/\s+\S*\z/, '') unless text[count - 1] == ' '
        "#{prefix}…"
      end

      def heading(title, top=0, size: 10)
        box(0, top + 3, 3, 11, ACCENT, 1)
        cell(title, 9, top, bounds.width - 9, 17, size: size)
      end

      def identity_header(identity, system, reserved: 74)
        left = draw_avatar(identity[:avatar]) ? 65 : 0
        width = bounds.width - left - reserved
        cell(system.upcase, left, 0, width, 11, size: 7.5, color: ACCENT)
        cell(identity[:name], left, 11, width, 32, size: 21)
        cell(identity[:details], left, 43, width, 14, size: 9.5, color: MUTED)
        level_badge(identity[:level]) if identity[:level]
      end

      def compact_stats(fields, top, height)
        grid(fields, top, height) do |title, value|
          box(0, 0, bounds.width, height, TINT)
          offset = (height - 28) / 2
          cell(title, 1, offset, bounds.width - 2, 12, size: 6.75, color: MUTED, align: :center)
          cell(value, 1, offset + 11, bounds.width - 2, 17, size: 10, align: :center)
        end
      end

      def level_badge(level)
        left = bounds.width - 58
        box(left, 0, 58, 56, INK, 7)
        cell(label(:level).upcase, left, 5, 58, 12, size: 7.5, color: 'FFFFFF', align: :center)
        cell(level, left, 15, 58, 35, size: 21, color: 'FFFFFF', align: :center)
      end

      def draw_avatar(avatar)
        return unless avatar&.attached?

        image StringIO.new(avatar.download), at: [0, bounds.top], fit: [54, 54]
      rescue ActiveStorage::FileNotFoundError, Prawn::Errors::UnsupportedImageType
        nil
      end

      def grid(items, top, height)
        return if items.empty?

        gap = 5
        width = ((bounds.width + gap) / items.size) - gap
        items.each_with_index do |item, index|
          region(index * (width + gap), top, width, height) { yield item }
        end
      end

      def stat_grid(items, top, height)
        grid(items, top, height) { |item| stat(item, height) }
      end

      def resource_grid(items, top, height)
        grid(items, top, height) do |title, current, maximum|
          width = bounds.width
          stroke_color LINE
          stroke_rounded_rectangle [0, height], width, height, 4
          cell(title, 3, 4, width - 6, 14, size: 8, color: MUTED, align: :center)
          cell(current, 4, 17, width - 8, height - 31, size: 18, color: 'C2C2C2', align: :center)
          next unless maximum

          cell("/ #{maximum}", 4, height - 18, width - 10, 15, size: 9.5, align: :right)
        end
      end

      def stat(item, height)
        width = bounds.width
        stat_background(width, height, item[:primary])
        cell(item[:label], 3, 4, width - 6, 13, size: 8, color: MUTED, align: :center)
        space = item[:hint] || item[:rank] ? 18 : 0
        cell(item[:value], 3, 15, width - space - 6, height - 19, size: 16, align: :center)
        stat_annotation(item, width, height)
      end

      def stat_annotation(item, width, height)
        if item[:rank]
          chevrons(item[:rank], width - 13, (height + 11) / 2.0)
        elsif item[:hint]
          cell(item[:hint], width - 23, 18, 19, height - 23, size: 7.5, color: ACCENT, align: :center)
        end
      end

      def stat_background(width, height, primary)
        box(0, 0, width, height, primary ? 'D9EDE8' : TINT)
        box((width / 2) - 8, 0, 16, 2, ACCENT, 1) if primary
      end

      def table_row(values, widths, top, height, header: false, size: header ? 7.5 : 8.75, padding: 4)
        x = 0
        values.each_with_index do |value, index|
          color = index.zero? ? INK : ACCENT
          cell(value, x + padding, top, widths[index] - (2 * padding), height,
               color: header ? MUTED : color, size: size, align: index.zero? ? :left : :center)
          x += widths[index]
        end
      end

      def table_heading(title, columns, widths)
        heading(title)
        table_row([nil, *columns.map { |key| label(key) }], widths, 0, 18, header: true)
        rule(21, ACCENT)
      end

      def check_list(title, rows, columns: %i[ability rank total])
        return if rows.empty?

        widths = columns.include?(:rank) ? [bounds.width - 109, 35, 36, 38] : [bounds.width - 80, 40, 40]
        table_heading(title, columns, widths)
        height = (bounds.height - 21) / rows.size
        rows.each_with_index do |row, index|
          check_row(row, widths, 21 + (index * height), height)
        end
      end

      def check_row(row, widths, top, height)
        if row.size == 4
          name, ability, rank, total = row
          center = widths[0] + widths[1] + (widths[2] / 2.0)
          chevrons(rank, center, top + (height / 2)) if rank
          row = [name, ability, nil, total]
        end
        table_row(row, widths, top, height)
        rule(top + height)
      end

      def mark_box(left, top, size, marked)
        bottom = bounds.top - top - size
        stroke_color '91A6A9'
        stroke_rounded_rectangle [left, bottom + size], size, size, 1.5
        return unless marked

        draw_cross(left, bottom, size)
      end

      def draw_cross(left, bottom, size)
        save_graphics_state do
          stroke_color 'B6B6B6'
          line_width(size / 9.0)
          stroke_line [left + 1, bottom + 1], [left + size - 1, bottom + size - 1]
          stroke_line [left + 1, bottom + size - 1], [left + size - 1, bottom + 1]
        end
      end

      def chevrons(rank, center, top)
        fill_color ACCENT
        peak = bounds.top - top + 2 + ((rank - 1) * 1.4)
        rank.times do
          fill_polygon [center, peak], [center + 5, peak - 3], [center + 5, peak - 4.5],
                       [center, peak - 1.5], [center - 5, peak - 4.5], [center - 5, peak - 3]
          peak -= 2.8
        end
      end

      def attack_table(attacks, top, available)
        return 0 if attacks.empty?

        layout = RowLayout.attacks(attacks, available - 21)
        height = 0
        region(0, top, bounds.width, available) do
          height = draw_attacks(layout)
          attack_overflow(layout, height) if layout.extra.positive?
        end
        height + layout.overflow_height
      end

      def attack_widths = [bounds.width - 146, 44, 58, 44]

      def attack_columns = %i[attack damage range]

      def attack_fields = %i[name bonus damage range]

      def draw_attacks(layout)
        widths = attack_widths
        table_heading(label(:attacks), attack_columns, widths)
        top = 21
        layout.rows.each do |item|
          attack_row(item, widths, top, layout.height)
          top += layout.height_of(item)
          rule(top)
        end
        top
      end

      def attack_overflow(layout, top)
        cell(label(:more, count: layout.extra), 0, top, bounds.width, layout.overflow_height, size: 7.5, align: :right)
      end

      def attack_row(item, widths, top, height)
        offset = top + ((height - 14) / 2)
        box(0, offset + 2, 2, 10, ACCENT, 1) if item[:ready]
        table_row(item.values_at(*attack_fields), widths, offset, 14)
        cell(item[:details], 4, offset + 11.5, bounds.width - 8, 11, size: 7.5, color: MUTED)
      end

      def detail_rows(rows, top, height)
        rows.each_with_index do |(title, value), index|
          offset = top + (height * index)
          cell(title, 0, offset, 68, height, size: 8, color: MUTED)
          cell(value, 69, offset, bounds.width - 69, height)
        end
      end

      def footer(name, system)
        top = bounds.height - 21
        rule(top)
        cell('CharKeeper', 0, top + 5, 70, 14, size: 8.5, color: ACCENT)
        cell("#{system}   /   #{name}", 72, top + 5, bounds.width - 220, 14, size: 7.5, color: MUTED)
        cell("#{Time.current.strftime('%d.%m.%Y %H:%M')}     /     #{page_number}", bounds.width - 145, top + 5, 145, 14,
             size: 7.5, align: :right, color: MUTED)
      end
    end
  end
end
