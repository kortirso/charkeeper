# frozen_string_literal: true

module Frontend
  module Dc20
    module Characters
      module Talents
        class FeaturesController < Frontend::Dc20::BaseController
          include SerializeRelation

          before_action :find_character

          def index
            serialize_relation(available_talents, ::Dc20::Characters::TalentSerializer, :talents)
          end

          private

          def find_character
            @character = authorized_scope(Character.all).dc20.find(params.expect(:character_id))
          end

          def available_talents
            ::Dc20Context::TalentRules.new(@character).multiclass_features
          end
        end
      end
    end
  end
end
