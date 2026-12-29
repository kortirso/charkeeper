# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Daggerheart
      module DomainCardsPage
        GROUP_HEADER = 32

        private

        def additional_page(name, system, sheet)
          cards = sheet.cards
          return if cards.empty?

          start_new_page
          compact_stats(sheet.card_stats, 0, 34)
          extra = cards.size - FeatsPage::FEAT_LIMIT
          card_groups(cards.groups(FeatsPage::FEAT_LIMIT), bounds.height - (extra.positive? ? 43 : 26))
          feat_overflow(extra) if extra.positive?
          footer(name, system)
        end

        def card_groups(groups, bottom)
          top = 45
          remaining = groups.values.sum { |rows| column_length(rows) }
          available = bottom - top - (GROUP_HEADER * groups.size)
          groups.each do |key, rows|
            length = column_length(rows)
            height = available * length / remaining
            used = card_group(key, rows, top, height)
            top += GROUP_HEADER + used
            available -= used
            remaining -= length
          end
        end

        def column_length(rows)
          (rows.size + 1) / 2
        end

        def card_group(key, rows, top, height)
          heading(label("daggerheart.#{key}"), top)
          rule(top + 20, Document::ACCENT)
          used = 0
          region(0, top + 26, bounds.width, height) { used = feat_columns(rows, height) }
          used
        end
      end
    end
  end
end
