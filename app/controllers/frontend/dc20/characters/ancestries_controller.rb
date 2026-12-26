# frozen_string_literal: true

module Frontend
  module Dc20
    module Characters
      class AncestriesController < Frontend::Dc20::BaseController
        before_action :find_character

        def index
          render json: ancestries, status: :ok
        end

        private

        def find_character
          @character = authorized_scope(Character.all).dc20.find(params.expect(:character_id))
        end

        def ancestries
          ::Dc20Context::AncestrySelection.saved(@character)
        end
      end
    end
  end
end
