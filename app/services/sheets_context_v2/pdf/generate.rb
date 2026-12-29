# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    class Generate
      PROVIDERS = {
        ::Pathfinder2::Character => Pathfinder2,
        ::Dnd5::Character => Dnd,
        ::Dnd2024::Character => Dnd,
        ::Dc20::Character => Dc20,
        ::Daggerheart::Character => Daggerheart,
        ::Nimble::Character => Nimble,
        ::Cosmere::Character => Cosmere,
        ::Cthulhu7::Character => Cthulhu7,
        ::Fate::Character => Fate
      }.freeze

      V2_ONLY = [::Nimble::Character, ::Cthulhu7::Character, ::Fate::Character].freeze

      def self.supports?(character, version: nil)
        PROVIDERS.key?(character.class) && (version != 'v1' || V2_ONLY.include?(character.class))
      end

      def call(character:, locale: nil)
        provider = PROVIDERS.fetch(character.class)
        language = (locale.presence || character.user.locale).to_s.split('-').first
        I18n.with_locale(language.in?(%w[en ru es]) ? language : :en) do
          provider::Template.new.render_sheet(provider::Sheet.new(character))
        end
      end
    end
  end
end
