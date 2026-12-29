# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Daggerheart
      module Formatting
        include TranslateHelper

        private

        def label(key)
          I18n.t(key, scope: 'services.sheets_context_v2.daggerheart', default: key.to_s)
        end

        def signed(value)
          value.positive? ? "+#{value}" : value.to_s
        end

        def trait_name(key)
          translate(::Daggerheart::Character.traits.dig(key, 'name')) || key
        end
      end
    end
  end
end
