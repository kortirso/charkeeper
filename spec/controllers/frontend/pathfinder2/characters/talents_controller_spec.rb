# frozen_string_literal: true

describe Frontend::Pathfinder2::Characters::TalentsController do
  let!(:user_session) { create :user_session }
  let(:access_token) { Authkeeper::GenerateTokenService.new.call(user_session: user_session)[:result] }
  let!(:character) { create :pathfinder2_character }
  let!(:user_character) { create :pathfinder2_character, user: user_session.user, data: { main_class: 'bard' } }
  let!(:feat) { create :feat, :pathfinder2, origin: 1, origin_values: ['dwarf'] }

  describe 'GET#index' do
    context 'for logged users' do
      before { create :character_feat, feat: feat, character: user_character, value: {} }

      context 'for unexisting character' do
        it 'returns error' do
          get :index, params: { character_id: 'unexisting', charkeeper_access_token: access_token }

          expect(response).to have_http_status :not_found
        end
      end

      context 'for not user character' do
        it 'returns error' do
          get :index, params: { character_id: character.id, charkeeper_access_token: access_token }

          expect(response).to have_http_status :not_found
        end
      end

      context 'for user character' do
        it 'returns data', :aggregate_failures do
          get :index, params: { character_id: user_character.id, charkeeper_access_token: access_token }

          response_values = response.parsed_body.dig('feats', 0)

          expect(response).to have_http_status :ok
          expect(response.parsed_body['feats'].size).to eq 1
          expect(response_values['origin']).to eq 'ancestry'
          expect(response_values.keys).to(
            contain_exactly('id', 'slug', 'title', 'description', 'origin', 'origin_values', 'conditions', 'info')
          )
        end
      end
    end
  end

  describe 'POST#create' do
    context 'for logged users' do
      context 'for unexisting character' do
        it 'returns error' do
          post :create, params: { character_id: 'unexisting', charkeeper_access_token: access_token }

          expect(response).to have_http_status :not_found
        end
      end

      context 'for not user character' do
        it 'returns error' do
          post :create, params: { character_id: character.id, charkeeper_access_token: access_token }

          expect(response).to have_http_status :not_found
        end
      end

      context 'for user character' do
        context 'for unexisting feat' do
          let(:request) {
            post :create, params: {
              character_id: user_character.id, feat: {
                id: 'unexisting', level: 1, type: 'additional'
              }, charkeeper_access_token: access_token
            }
          }

          it 'does not create character feat', :aggregate_failures do
            expect { request }.not_to change(Pathfinder2::Character::Feat, :count)
            expect(response).to have_http_status :not_found
          end
        end

        context 'for existing feat' do
          let(:request) {
            post :create, params: {
              character_id: user_character.id,
              charkeeper_access_token: access_token,
              feat: { id: feat.id, level: 1, type: 'additional' }
            }
          }

          it 'creates character feat', :aggregate_failures do
            expect { request }.to change(user_character.feats, :count).by(1)
            expect(response).to have_http_status :ok
          end
        end
      end
    end
  end

  describe 'leveling selections' do
    let(:request_params) { { character_id: user_character.id, charkeeper_access_token: access_token } }

    it 'returns multiple distinct selected feats', :aggregate_failures do
      other_feat = create :feat, :pathfinder2, origin: 0
      post :create, params: request_params.merge(feat: { id: feat.id, level: 1, type: 'ancestry' })
      post :create, params: request_params.merge(feat: { id: other_feat.id, level: 3, type: 'general' })

      get :index, params: request_params.merge(all_selections: 'true')

      expect(response).to have_http_status :ok
      expect(response.parsed_body['character_feats'].map { |selection| selection.dig('feat', 'id') }).to(
        contain_exactly(feat.id, other_feat.id)
      )
    end

    it 'keeps remaining selections when removing a feat from one level', :aggregate_failures do
      post :create, params: request_params.merge(feat: { id: feat.id, level: 1, type: 'ancestry' })
      post :create, params: request_params.merge(feat: { id: feat.id, level: 5, type: 'additional' })

      get :index, params: request_params.merge(all_selections: 'true')
      expect(response.parsed_body['character_feats'].pluck('level')).to eq [1, 5]

      character_feat = user_character.feats.find_by!(feat: feat)
      delete :destroy, params: request_params.merge(id: character_feat.id, selection: { level: 1, type: 'ancestry' })

      expect(response).to have_http_status :ok
      expect(character_feat.reload.selected_count).to eq 1
      expect(user_character.reload.data.selected_feats[feat.id]).to eq [{ 'level' => 5, 'type' => 'additional' }]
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
        context 'for unexisting feat' do
          let(:request) {
            delete :destroy, params: { character_id: user_character.id, id: 'unexisting', charkeeper_access_token: access_token }
          }

          it 'does not delete character feat', :aggregate_failures do
            expect { request }.not_to change(Pathfinder2::Character::Feat, :count)
            expect(response).to have_http_status :not_found
          end
        end

        context 'for existing feat' do
          let!(:character_feat) { create :character_feat, feat: feat, character: user_character }
          let(:request) {
            delete :destroy, params: {
              character_id: user_character.id, id: character_feat.id, charkeeper_access_token: access_token
            }
          }

          it 'deletes character feat', :aggregate_failures do
            expect { request }.to change(user_character.feats, :count).by(-1)
            expect(response).to have_http_status :ok
            expect(response.parsed_body).to eq({ 'result' => 'ok' })
          end
        end
      end
    end
  end
end
