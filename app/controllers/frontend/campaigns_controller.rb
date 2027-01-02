# frozen_string_literal: true

module Frontend
  class CampaignsController < Frontend::BaseController
    include Deps[
      add_service: 'commands.campaigns_context.add_campaign',
      change: 'commands.campaigns_context.change'
    ]
    include SerializeRelation
    include SerializeResource

    before_action :find_campaign, only: %i[update destroy]
    before_action :find_campaign_for_show, only: %i[show]

    def index
      relation = campaigns.in_list_order
      serialize_relation(relation, ::CampaignSerializer, :campaigns, { except: %i[characters] }, { user: current_user })
    end

    def show
      serialize_resource(@campaign, ::CampaignSerializer, :campaign, {}, :ok, { user: current_user })
    end

    def create
      case add_service.call(campaign_params.merge(user: current_user))
      in { errors: errors, errors_list: errors_list } then unprocessable_response(errors, errors_list)
      in { result: result }
        serialize_resource(result, ::CampaignSerializer, :campaign, { except: %i[characters] }, :created, { user: current_user })
      end
    end

    def update
      authorize! @campaign, to: :destroy?
      case change.call(campaign_params.merge(campaign: @campaign))
      in { errors: errors, errors_list: errors_list } then unprocessable_response(errors, errors_list)
      else only_head_response
      end
    end

    def destroy
      authorize! @campaign, to: :destroy?
      @campaign.destroy
      only_head_response
    end

    private

    def find_campaign
      @campaign = Campaign.where(user_id: current_user.id).find(params.expect(:id))
    end

    def find_campaign_for_show
      # own campaigns + campaigns with character + campaign with pregens
      @campaign = campaigns.or(Campaign.where(pregens: true)).find(params.expect(:id))
    end

    def campaign_params
      params.require(:campaign).permit!.to_h
    end

    # own campaigns + campaigns with character
    def campaigns
      Campaign.where(user_id: current_user.id)
        .or(
          Campaign.where(id: Campaign::Character.where(character_id: current_user.characters.select(:id)).select(:campaign_id))
        )
    end
  end
end
