# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Dc20
      module Formatting
        include TranslateHelper

        private

        def label(key)
          I18n.t(key, scope: 'services.sheets_context_v2.dc20', default: key.to_s)
        end

        def catalog(group, key)
          translate(::Dc20::Character.config.dig(group, key, 'name')) || key
        end

        def signed(value)
          value.positive? ? "+#{value}" : value.to_s
        end

        def cost(price)
          price.to_h.map { |key, amount| "#{amount || 'X'} #{label(key)}" }.join(', ')
        end

        def distance(value)
          text = (value.is_a?(Hash) ? translate(value) : value).to_s.strip
          return label(:self) if %w[self 0].include?(text.downcase)

          spaces = text.match(/\A(\d+(?:\.\d+)?)(?:\s+spaces?)?\z/i)
          spaces ? "#{spaces[1]} #{label(:spaces)}" : text
        end
      end
    end
  end
end
