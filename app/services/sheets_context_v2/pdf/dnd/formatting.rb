# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Dnd
      module Formatting
        include TranslateHelper

        def classic?
          character.is_a?(::Dnd5::Character)
        end

        private

        def label(key)
          I18n.t(key, scope: 'services.sheets_context_v2.dnd')
        end

        def signed(value)
          return if value.nil?

          value.positive? ? "+#{value}" : value.to_s
        end

        def ability(key)
          translate(::Dnd2024::Character.abilities.dig(key, 'shortName'))
        end

        def class_name(key)
          translate(character.class.class_info(key)&.dig('name')) || key
        end
      end
    end
  end
end
