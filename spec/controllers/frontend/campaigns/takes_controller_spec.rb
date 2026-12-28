# frozen_string_literal: true

describe Frontend::Campaigns::TakesController do
  let!(:user_session) { create :user_session }
  let(:access_token) { Authkeeper::GenerateTokenService.new.call(user_session: user_session)[:result] }
  let!(:campaign) { create :campaign, :daggerheart }

  describe 'POST#create' do
    let!(:character) { create :character, :daggerheart, user: campaign.user }

    before { create :campaign_character, campaign: campaign, character: character }

    context 'for logged users' do
      context 'for unexisting campaign' do
        let(:request) {
          post :create, params: {
            campaign_id: 'unexisting', character_id: character.id, charkeeper_access_token: access_token
          }
        }

        it 'returns error' do
          request

          expect(response).to have_http_status :not_found
        end
      end

      context 'for not valid campaign' do
        let(:request) {
          post :create, params: {
            campaign_id: campaign.id, character_id: character.id, charkeeper_access_token: access_token
          }
        }

        it 'returns error' do
          request

          expect(response).to have_http_status :not_found
        end
      end

      context 'for valid campaign' do
        before { campaign.update!(pregens: true) }

        context 'for unexisting character' do
          let(:request) {
            post :create, params: {
              campaign_id: campaign.id, character_id: 'unexisting', charkeeper_access_token: access_token
            }
          }

          it 'returns error' do
            request

            expect(response).to have_http_status :not_found
          end
        end

        context 'for valid character' do
          let(:request) {
            post :create, params: {
              campaign_id: campaign.id, character_id: character.id, charkeeper_access_token: access_token
            }
          }

          it 'transfers character', :aggregate_failures do
            request

            expect(response).to have_http_status :ok
            expect(character.reload.user).to eq user_session.user
          end
        end
      end
    end
  end
end
