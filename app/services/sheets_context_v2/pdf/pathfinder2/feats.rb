# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Pathfinder2
      class Feats < SheetsContextV2::Pdf::Feats
        private

        def label(key, **params)
          I18n.t(key, scope: 'services.sheets_context_v2.pathfinder2', **params)
        end

        def cost(price)
          return if price.blank?

          actions = label(:actions, count: price['a']) if price['a']
          reaction = label(:reaction) if price.key?('r')
          [actions, reaction].compact.join(' / ')
        end
      end
    end
  end
end
