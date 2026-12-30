# frozen_string_literal: true

describe Frontend::Characters::CustomResourcesController do
  let!(:user_session) { create :user_session }
  let(:access_token) { Authkeeper::GenerateTokenService.new.call(user_session: user_session)[:result] }

  let!(:character) { create :character }
  let!(:user_character) { create :character, user: user_session.user }

  describe 'POST#create' do
    context 'for logged users' do
      context 'for unexisting character' do
        it 'returns error' do
          post :create, params: {
            character_id: 'unexisting', resource: { name: 'title' }, charkeeper_access_token: access_token
          }

          expect(response).to have_http_status :not_found
        end
      end

      context 'for not user character' do
        it 'returns error' do
          post :create, params: {
            character_id: character.id, resource: { name: 'title' }, charkeeper_access_token: access_token
          }

          expect(response).to have_http_status :not_found
        end
      end

      context 'for user character' do
        context 'for invalid params' do
          let(:request) {
            post :create, params: {
              character_id: user_character.id, resource: { name: '' }, charkeeper_access_token: access_token
            }
          }

          it 'does not create character resource', :aggregate_failures do
            expect { request }.not_to change(user_character.custom_resources, :count)
            expect(response).to have_http_status :unprocessable_content
          end
        end

        context 'for valid params' do
          let(:request) {
            post :create, params: {
              character_id: user_character.id, resource: { name: 'title', max_value: 2 }, charkeeper_access_token: access_token
            }
          }

          it 'creates character resource', :aggregate_failures do
            expect { request }.to change(user_character.custom_resources, :count).by(1)
            expect(response).to have_http_status :created
            expect(response.parsed_body['custom_resource'].keys).to contain_exactly(
              'id', 'value', 'custom_resources_name', 'custom_resources_max_value', 'custom_resources_id', 'custom_resources_kind'
            )
          end
        end
      end
    end
  end

  describe 'DELETE#destroy' do
    context 'for logged users' do
      context 'for unexisting character' do
        it 'returns error' do
          delete :destroy, params: { character_id: 'unexisting', id: 'unexisting', charkeeper_access_token: access_token }

          expect(response).to have_http_status :not_found
        end
      end

      context 'for not user character' do
        it 'returns error' do
          delete :destroy, params: { character_id: character.id, id: 'unexisting', charkeeper_access_token: access_token }

          expect(response).to have_http_status :not_found
        end
      end

      context 'for user character' do
        context 'for unexisting resource' do
          let(:request) {
            delete :destroy, params: {
              character_id: user_character.id,
              id: 'unexisting',
              charkeeper_access_token: access_token
            }
          }

          it 'does not delete character resource', :aggregate_failures do
            expect { request }.not_to change(CustomResource, :count)
            expect(response).to have_http_status :not_found
          end
        end

        context 'for existing resource' do
          let!(:resource) { create :custom_resource, resourceable: user_character }
          let(:request) {
            delete :destroy, params: {
              character_id: user_character.id,
              id: resource.id,
              charkeeper_access_token: access_token
            }
          }

          it 'deletes character resource', :aggregate_failures do
            expect { request }.to change(user_character.custom_resources, :count).by(-1)
            expect(response).to have_http_status :ok
            expect(response.parsed_body).to eq({ 'result' => 'ok' })
          end
        end
      end
    end
  end
end
