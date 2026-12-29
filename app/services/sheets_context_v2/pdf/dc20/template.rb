# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Dc20
      class Template < Document
        include AbilityTiles

        SPELL_FIELDS = { name: 159, school: 83, source: 78, cost: 78, range: 52, duration: 77 }.freeze
        MIN_ROW_HEIGHT = 16
        LIST_SPACING = 64 # Two headers and the gaps between sections.

        private

        def inventory_value = :price

        def spell_columns = SPELL_FIELDS

        def spell_label(key)
          return label("dc20.#{key}") if %i[school source].include?(key)

          super
        end

        def overview(sheet)
          grid([sheet.prime, *sheet.abilities, sheet.mastery], 70, 60) do |item|
            item[:save] ? ability_tile(item) : stat(item, 60)
          end
          region(0, 146, 222, 594) { checks(sheet) }
          region(240, 146, bounds.width - 240, 594) { battle(sheet) }
        end

        def checks(sheet)
          details = sheet.details
          space = bounds.height - 103 - (details.size * 16)
          top = lists(sheet, space)
          passive_checks(sheet.passive, top)
          detail_rows(details, top + 96, 16)
        end

        def passive_checks(items, top)
          heading(label('dc20.passive'), top)
          items.each_slice(2).with_index do |pair, index|
            compact_stats(pair, top + 21 + (index * 34), 30)
          end
        end

        def lists(sheet, space)
          skills = sheet.skills
          available = space - LIST_SPACING
          available -= 15 if (skills.size + sheet.trade_count) * MIN_ROW_HEIGHT > available
          limit = (available / MIN_ROW_HEIGHT).floor - skills.size
          trades = sheet.trades(limit: limit)
          top = draw_lists(skills, trades, available)
          list_bottom(top, sheet.trade_count - trades.size)
        end

        def list_bottom(top, extra)
          return top + 10 unless extra.positive?

          cell(label(:more, count: extra), 0, top, bounds.width, 15, size: 7.5, align: :right)
          top + 25
        end

        def draw_lists(skills, trades, available)
          height = [available / (skills.size + trades.size), 21].min
          top = draw_checks(skills, :skills, 0, height) + 12
          draw_checks(trades, 'dc20.trades', top, height)
        end

        def draw_checks(rows, title, top, height)
          size = 21 + (height * rows.size)
          region(0, top, bounds.width, size) { check_list(label(title), rows) }
          top + size
        end

        def battle(sheet)
          defense_table(sheet.defenses)
          sheet.metrics.each_slice(4).with_index { |row, index| compact_stats(row, 77 + (index * 39), 34) }
          heading(label(:resources), 162)
          resource_grid(sheet.resources, 184, 62)
          compact_stats(sheet.thresholds, 252, 32)
          attack_table(sheet.attacks, 296, bounds.height - 296)
        end

        def defense_table(rows)
          widths = [bounds.width - 158, 50, 54, 54]
          table_heading(label('dc20.defenses'), %w[dc20.normal dc20.heavy dc20.brutal], widths)
          rows.each_with_index do |row, index|
            table_row(row, widths, 21 + (index * 22), 22)
            rule(43 + (index * 22))
          end
        end
      end
    end
  end
end
