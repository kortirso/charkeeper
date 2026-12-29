# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Nimble
      class Template < Document
        include AbilityTiles

        SPELL_FIELDS = { rank: 33, name: 159, school: 76, time: 52, range: 53, target: 75, roll: 79 }.freeze

        private

        def inventory_value = :price

        def attack_columns = %w[nimble.critical damage range]

        def spell_columns = SPELL_FIELDS

        def spell_label(key)
          return label("nimble.#{key}") if %i[school time roll].include?(key)

          super
        end

        def overview(sheet)
          grid(sheet.abilities, 70, 60) { |item| ability_tile(item) }
          stat_grid(sheet.metrics, 141, 51)
          heading(label(:resources), 205)
          resource_grid(sheet.resources, 227, 65)
          checks(sheet)
          region(233, 310, bounds.width - 233, 430) { attack_table(sheet.attacks, 0, bounds.height) }
        end

        def checks(sheet)
          region(0, 310, 215, 287) { check_list(label(:skills), sheet.skills, columns: %i[ability modifier]) }
          region(0, 611, 215, 129) { detail_rows(sheet.details, 0, 21) }
        end
      end
    end
  end
end
