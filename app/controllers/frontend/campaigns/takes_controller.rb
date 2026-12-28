# frozen_string_literal: true

module Frontend
  module Campaigns
    class TakesController < Frontend::BaseController
      include Deps[take_character: 'commands.campaigns_context.characters.take']
      include SerializeResource

      before_action :find_campaign, only: %i[create]
      before_action :find_character, only: %i[create]

      def create
        case take_character.call({ user: current_user, character: @character })
        in { errors: errors, errors_list: errors_list } then unprocessable_response(errors, errors_list)
        else only_head_response
        end
      end

      private

      def find_campaign
        @campaign = Campaign.where.not(user_id: current_user.id).where(pregens: true).find(params.expect(:campaign_id))
      end

      def find_character
        @character = @campaign.characters.where(user_id: @campaign.user_id).find(params.expect(:character_id))
      end
    end
  end
end
