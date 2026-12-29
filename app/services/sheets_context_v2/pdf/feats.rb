# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    class Feats
      include TranslateHelper

      def initialize(character, features)
        @character = character
        @features = features
      end

      delegate :size, :empty?, to: :@features

      def rows(limit)
        features = @features.first(limit)
        notes = feature_notes(features)
        features.map { |feature| row(feature, notes[feature[:id]]) }
      end

      private

      def feature_notes(features)
        @character.feats.where(id: features.pluck(:id)).pluck(:id, :notes).to_h
      end

      def row(feature, note)
        {
          title: feature[:title], cost: cost(feature[:price]),
          details: [uses(feature), choice(feature)].compact_blank.join(' · '),
          description: feature[:description].to_s.squish,
          notes: note.to_s.squish.presence
        }
      end

      def uses(feature)
        limit = feature[:limit]
        return unless limit.is_a?(Numeric)

        used = feature[:used_count]
        remaining = limit.zero? ? -used.to_i : "#{limit - (used || limit)} / #{limit}"
        refresh = label(feature[:limit_refresh]) if feature[:limit_refresh]
        [remaining, refresh].compact.join(' · ')
      end

      def choice(feature)
        return feature[:value] if feature[:kind] == 'text'
        return if feature[:options].blank?

        Array(feature[:value]).filter_map { |key| translate(feature[:options][key]) }.join(', ')
      end
    end
  end
end
