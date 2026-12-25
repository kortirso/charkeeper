# frozen_string_literal: true

module Frontend
  module Dc20
    class ManeuversController < Frontend::Dc20::BaseController
      include SerializeRelation

      def index
        serialize_relation_v2(
          ::Dc20::Feat.maneuvers,
          ::Dc20::FeatSerializer,
          :maneuvers,
          cache_options: { key: "dc20_maneuvers/#{I18n.locale}/1.0.0", expires_in: 24.hours }
        )
      end
    end
  end
end
