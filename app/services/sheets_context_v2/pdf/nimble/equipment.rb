# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Nimble
      class Equipment < SheetsContextV2::Pdf::Equipment
        def summary
          [
            { label: I18n.t('services.sheets_context_v2.nimble.money'), value: character.data.money },
            { label: I18n.t('services.sheets_context_v2.nimble.inventory'), value: @capacity }
          ]
        end

        private

        def item_value(item)
          { price: item.data.price }
        end
      end
    end
  end
end
