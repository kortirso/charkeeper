# frozen_string_literal: true

describe Frontend::Dnd2024::Characters::SpellsController do
  let!(:user_session) { create :user_session }
  let(:access_token) { Authkeeper::GenerateTokenService.new.call(user_session: user_session)[:result] }
  let!(:character) { create :dnd2024_character }
  let!(:user_character) { create :dnd2024_character, user: user_session.user, data: { main_class: 'bard' } }
  let!(:spell) { create :feat, :dnd2024_bardic_inspiration, origin: 6 }

  describe 'GET#index' do
    context 'for logged users' do
      before { create :character_feat, feat: spell, character: user_character, value: {} }

      context 'for unexisting character' do
        it 'returns error' do
          get :index, params: { character_id: 'unexisting', charkeeper_access_token: access_token, version: '0.4.5' }

          expect(response).to have_http_status :not_found
        end
      end

      context 'for not user character' do
        it 'returns error' do
          get :index, params: { character_id: character.id, charkeeper_access_token: access_token, version: '0.4.5' }

          expect(response).to have_http_status :not_found
        end
      end

      context 'for user character' do
        it 'returns data', :aggregate_failures do
          get :index, params: { character_id: user_character.id, charkeeper_access_token: access_token, version: '0.4.5' }

          response_values = response.parsed_body.dig('spells', 0)

          expect(response).to have_http_status :ok
          expect(response.parsed_body['spells'].size).to eq 1
          expect(response_values.keys).to(
            contain_exactly('id', 'ready_to_use', 'prepared_by', 'spell_ability', 'notes', 'spell', 'feat_id')
          )
        end
      end
    end
  end

  describe 'POST#create' do
    context 'for logged users' do
      context 'for unexisting character' do
        it 'returns error' do
          post :create, params: { character_id: 'unexisting', charkeeper_access_token: access_token, version: '0.4.5' }

          expect(response).to have_http_status :not_found
        end
      end

      context 'for not user character' do
        it 'returns error' do
          post :create, params: { character_id: character.id, charkeeper_access_token: access_token, version: '0.4.5' }

          expect(response).to have_http_status :not_found
        end
      end

      context 'for user character' do
        context 'for unexisting spell' do
          let(:request) {
            post :create, params: {
              character_id: user_character.id, spell_id: 'unexisting', charkeeper_access_token: access_token, version: '0.4.5'
            }
          }

          it 'does not create character spell', :aggregate_failures do
            expect { request }.not_to change(Dnd2024::Character::Feat, :count)
            expect(response).to have_http_status :not_found
          end
        end

        context 'when learning a spell' do
          let(:spell) { create :dnd2024_spell, info: { 'level' => level } }
          let(:target) { 'wizard' }
          let(:level) { 1 }

          before do
            post :create, params: {
              character_id: user_character.id, spell_id: spell.id, target_spell_class: target,
              charkeeper_access_token: access_token, version: '0.5.19'
            }
          end

          context 'with a cantrip' do
            let(:level) { 0 }

            it 'can be used immediately' do
              expect(response.parsed_body.dig('spell', 'ready_to_use')).to be(true)
            end
          end

          it 'requires preparation for a wizard' do
            expect(response.parsed_body.dig('spell', 'ready_to_use')).to be(false)
          end

          context 'when a bard learns a spell outside its list' do
            let(:target) { 'bard' }
            let(:spell) { create :dnd2024_spell, origin_values: ['wizard'], info: { 'level' => level } }

            it 'adds it to the book without preparing it' do
              expect(response.parsed_body['spell']).to include('prepared_by' => 'bard', 'ready_to_use' => false)
            end
          end

          context 'when choosing an innate spell' do
            let(:target) { 'innate' }

            it 'is available independently of class preparation' do
              expect(response.parsed_body['spell']).to include('prepared_by' => 'innate', 'ready_to_use' => true)
            end
          end
        end

        context 'for existing spell' do
          let(:request) {
            post :create, params: {
              character_id: user_character.id,
              spell_id: spell.id,
              target_spell_class: 'paladin',
              charkeeper_access_token: access_token,
              version: '0.4.5'
            }
          }

          it 'creates character spell', :aggregate_failures do
            expect { request }.to change(user_character.feats, :count).by(1)
            expect(response).to have_http_status :created
            expect(response.parsed_body['spell'].keys).to(
              contain_exactly('id', 'ready_to_use', 'prepared_by', 'spell_ability', 'notes', 'spell', 'feat_id')
            )
          end
        end
      end
    end
  end

  describe 'PATCH#update' do
    context 'for logged users' do
      context 'for unexisting character' do
        it 'returns error' do
          patch :update, params: {
            character_id: 'unexisting', id: 'unexisting', charkeeper_access_token: access_token, version: '0.4.5'
          }

          expect(response).to have_http_status :not_found
        end
      end

      context 'for not user character' do
        it 'returns error' do
          patch :update, params: {
            character_id: character.id, id: 'unexisting', charkeeper_access_token: access_token, version: '0.4.5'
          }

          expect(response).to have_http_status :not_found
        end
      end

      context 'for user character' do
        context 'for unexisting spell' do
          let(:request) {
            patch :update, params: {
              character_id: user_character.id,
              id: 'unexisting',
              ready_to_use: false,
              charkeeper_access_token: access_token,
              version: '0.4.5'
            }
          }

          it 'does not update character spell' do
            request

            expect(response).to have_http_status :not_found
          end
        end

        context 'for existing spell' do
          let!(:character_spell) {
            create :character_feat, feat: spell, character: user_character, ready_to_use: true
          }
          let(:request) {
            patch :update, params: {
              character_id: user_character.id,
              id: character_spell.id,
              ready_to_use: false,
              charkeeper_access_token: access_token,
              version: '0.4.5'
            }
          }

          it 'updates character spell', :aggregate_failures do
            request

            expect(character_spell.reload.ready_to_use).to be_falsy
            expect(response).to have_http_status :ok
            expect(response.parsed_body).to eq({ 'result' => 'ok' })
          end
        end
      end
    end
  end

  describe 'DELETE#destroy' do
    context 'for logged users' do
      context 'for unexisting character' do
        it 'returns error' do
          delete :destroy, params: {
            character_id: 'unexisting', id: 'unexisting', charkeeper_access_token: access_token, version: '0.4.5'
          }

          expect(response).to have_http_status :not_found
        end
      end

      context 'for not user character' do
        it 'returns error' do
          delete :destroy, params: {
            character_id: character.id, id: 'unexisting', charkeeper_access_token: access_token, version: '0.4.5'
          }

          expect(response).to have_http_status :not_found
        end
      end

      context 'for user character' do
        context 'for unexisting spell' do
          let(:request) {
            delete :destroy, params: {
              character_id: user_character.id,
              id: 'unexisting',
              charkeeper_access_token: access_token,
              version: '0.4.5'
            }
          }

          it 'does not delete character spell', :aggregate_failures do
            expect { request }.not_to change(Dnd2024::Character::Feat, :count)
            expect(response).to have_http_status :not_found
          end
        end

        context 'with the same spell for two classes' do
          let!(:bard) { create :character_feat, feat: spell, character: user_character, value: { prepared_by: 'bard' } }
          let!(:wizard) { create :character_feat, feat: spell, character: user_character, value: { prepared_by: 'wizard' } }

          it 'only forgets the selected spell entry' do
            delete :destroy, params: {
              character_id: user_character.id, id: spell.id, character_spell_id: wizard.id,
              charkeeper_access_token: access_token, version: '0.5.19'
            }

            expect(user_character.feats.where(feat: spell)).to contain_exactly(bard)
          end
        end

        context 'for existing spell' do
          let(:request) {
            delete :destroy, params: {
              character_id: user_character.id,
              id: spell.id,
              charkeeper_access_token: access_token,
              version: '0.4.5'
            }
          }

          before { create :character_feat, feat: spell, character: user_character }

          it 'deletes character spell', :aggregate_failures do
            expect { request }.to change(user_character.feats, :count).by(-1)
            expect(response).to have_http_status :ok
            expect(response.parsed_body).to eq({ 'result' => 'ok' })
          end
        end
      end
    end
  end
end
