# frozen_string_literal: true

describe Frontend::Characters::ResourcesController do
  let!(:user_session) { create :user_session }
  let(:access_token) { Authkeeper::GenerateTokenService.new.call(user_session: user_session)[:result] }

  let!(:character) { create :character }
  let!(:user_character) { create :character, user: user_session.user }

  describe 'PATCH#update' do
    context 'for logged users' do
      context 'for unexisting character' do
        it 'returns error' do
          patch :update, params: {
            character_id: 'unexisting', id: 'unexisting', charkeeper_access_token: access_token, resource: { value: 1 }
          }

          expect(response).to have_http_status :not_found
        end
      end

      context 'for not user character' do
        it 'returns error' do
          patch :update, params: {
            character_id: character.id, id: 'unexisting', charkeeper_access_token: access_token, resource: { value: 1 }
          }

          expect(response).to have_http_status :not_found
        end
      end

      context 'for user character' do
        context 'for unexisting resource' do
          let(:request) {
            patch :update, params: {
              character_id: user_character.id,
              id: 'unexisting',
              resource: { value: 1 },
              charkeeper_access_token: access_token
            }
          }

          it 'does not update character resource', :aggregate_failures do
            request

            expect(response).to have_http_status :not_found
          end
        end

        context 'for existing resource' do
          let!(:resource) { create :character_resource, character: user_character }

          context 'for invalid params' do
            let(:request) {
              patch :update, params: {
                character_id: user_character.id,
                id: resource.id,
                resource: { value: -1 },
                charkeeper_access_token: access_token
              }
            }

            it 'updates character resource', :aggregate_failures do
              request

              expect(resource.reload.value).not_to eq(-1)
              expect(response).to have_http_status :unprocessable_content
            end
          end

          context 'for valid params' do
            let(:request) {
              patch :update, params: {
                character_id: user_character.id,
                id: resource.id,
                resource: { value: 1 },
                charkeeper_access_token: access_token
              }
            }

            it 'updates character resource', :aggregate_failures do
              request

              expect(resource.reload.value).to eq 1
              expect(response).to have_http_status :ok
              expect(response.parsed_body).to eq({ 'result' => 'ok' })
            end
          end
        end
      end
    end
  end
end
