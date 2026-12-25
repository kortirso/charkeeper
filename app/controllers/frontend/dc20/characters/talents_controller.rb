# frozen_string_literal: true

module Frontend
  module Dc20
    module Characters
      class TalentsController < Frontend::Dc20::BaseController
        include Deps[
          add_talent: 'commands.characters_context.dc20.talents.add'
        ]
        include SerializeRelation

        before_action :find_character
        before_action :find_talent, only: %i[create]
        before_action :find_feat, only: %i[create]

        def index
          rules = ::Dc20::TalentRules.new(@character)
          serialize_relation(
            rules.available, ::Dc20::Characters::TalentSerializer, :talents, {}, { rules: rules, data: @character.data }
          )
        end

        def create
          case add_talent.call(selection.merge(character: @character, talent: @talent, feat: @feat).compact)
          in { errors: errors, errors_list: errors_list } then unprocessable_response(errors, errors_list)
          else only_head_response
          end
        end

        private

        def find_character
          @character = authorized_scope(Character.all).dc20.find(params.expect(:character_id))
        end

        def find_talent
          @talent = ::Dc20::Feat.where(origin: 'talent').find(params.expect(:talent_id))
        end

        def find_feat
          @feat = ::Dc20::Feat.find(params.expect(:talent_feature_id)) if params[:talent_feature_id].present?
        end

        def selection
          params.permit(:additional, :paragon, picks: []).to_h.symbolize_keys
        end
      end
    end
  end
end
