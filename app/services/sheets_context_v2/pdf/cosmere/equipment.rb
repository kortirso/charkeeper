# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Cosmere
      class Equipment < SheetsContextV2::Pdf::Equipment
        def coins
          [{ label: label(:money), value: character.data.money }]
        end

        private

        def label(key)
          I18n.t(key, scope: 'services.sheets_context_v2.cosmere')
        end
      end
    end
  end
end
