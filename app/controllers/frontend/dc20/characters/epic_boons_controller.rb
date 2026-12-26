# frozen_string_literal: true

module Frontend
  module Dc20
    module Characters
      class EpicBoonsController < Frontend::Dc20::BaseController
        include Deps[add_boon: 'commands.characters_context.dc20.epic_boons.add']
        include SerializeRelation
        include SerializeResource

        before_action :find_character

        def index
          catalog = ::Dc20::Feat.epic_boons.order(:slug).reject(&:retired?)
          serialize_relation(catalog, ::Dc20::Characters::EpicBoonSerializer, :epic_boons, {}, { data: @character.data })
        end

        def create
          selection = params.permit(:boon_id, :option).to_h.symbolize_keys
          case add_boon.call(selection.merge(character: @character))
          in { errors: errors, errors_list: errors_list } then unprocessable_response(errors, errors_list)
          in { result: result } then serialize_resource(result, ::Dc20::CharacterSerializer, :character, {}, :created)
          end
        end

        private

        def find_character
          @character = authorized_scope(Character.all).dc20.find(params.expect(:character_id))
        end
      end
    end
  end
end
