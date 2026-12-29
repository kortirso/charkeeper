# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Dc20
      class Equipment < SheetsContextV2::Pdf::Equipment
        def summary
          [{ label: I18n.t('services.sheets_context.gold.gold'), value: character.data.money }]
        end

        private

        def item_value(item)
          { price: item.data.price }
        end
      end
    end
  end
end
