# frozen_string_literal: true

module Frontend
  module Dc20
    module Config
      class SummonsController < Frontend::Dc20::BaseController
        def index
          render json: { config: ::Dc20::Summon.config.slice('kinds', 'traits') }, status: :ok
        end
      end
    end
  end
end
