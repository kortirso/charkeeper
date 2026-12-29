# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Dnd
      class Feats < SheetsContextV2::Pdf::Feats
        include Formatting

        private

        def cost(price)
          price.to_h.map do |key, amount|
            action = I18n.t(key.upcase, scope: 'services.sheets_context.dnd.actions', default: key.upcase)
            [amount, action].join(' ')
          end.join(' / ')
        end
      end
    end
  end
end
