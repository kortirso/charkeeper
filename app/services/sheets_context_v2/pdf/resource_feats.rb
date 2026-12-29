# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    class ResourceFeats < Feats
      private

      def label(key)
        I18n.t(key, scope: 'services.sheets_context_v2.feat', default: key.to_s.upcase)
      end

      def cost(price)
        price.to_h.map { |key, amount| "#{amount || 'X'} #{label(key)}" }.join(', ')
      end

      def row(feature, note)
        result = super
        result[:details] = [result[:details], tokens(feature), dice(feature)].compact_blank.join(' · ')
        result
      end

      def tokens(feature)
        return unless feature[:tokens]

        maximum = feature[:tokens_max] unless feature[:tokens_max] == 'none'
        value = [feature[:tokens], maximum].compact.join(' / ')
        "#{label(:tokens)} #{value}"
      end

      def dice(feature)
        settings = feature[:dice_settings]
        return unless settings&.dig('value')

        values = Array(feature[:dices]).join(', ')
        ["#{settings['limit']}d#{settings['value']}", values].compact_blank.join(' · ')
      end
    end
  end
end
