# frozen_string_literal: true

module Frontend
  module Daggerheart
    module Characters
      class LootItemsController < Frontend::Daggerheart::BaseController
        def create
          result = LootTablesContext::Daggerheart::AddItemService.new.call(character: character, token: params.expect(:token))
          return unprocessable_response(result[:errors], result[:errors]) if result[:errors]

          only_head_response
        end

        private

        def character
          authorized_scope(Character.all).daggerheart.find(params.expect(:character_id))
        end
      end
    end
  end
end
