# frozen_string_literal: true

describe Frontend::Pathfinder2::Characters::SpellsController do
  let!(:user_session) { create :user_session }
  let(:access_token) { Authkeeper::GenerateTokenService.new.call(user_session: user_session)[:result] }
  let!(:character) { create :pathfinder2_character }
  let!(:user_character) { create :pathfinder2_character, user: user_session.user, data: { main_class: 'bard' } }
  let!(:spell) { create :feat, :pathfinder2, origin: 4, origin_value: 'arcane', origin_values: [] }

  describe 'GET#index' do
    context 'for logged users' do
      before { create :character_feat, feat: spell, character: user_character, value: {} }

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

          response_values = response.parsed_body.dig('spells', 0)

          expect(response).to have_http_status :ok
          expect(response.parsed_body['spells'].size).to eq 1
          expect(response_values.keys).to contain_exactly('id', 'notes', 'spell', 'ready_to_use', 'value', 'kind', 'prepared_by')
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
        context 'for unexisting spell' do
          let(:request) {
            post :create, params: {
              character_id: user_character.id, spell_id: 'unexisting', charkeeper_access_token: access_token
            }
          }

          it 'does not create character spell', :aggregate_failures do
            expect { request }.not_to change(Pathfinder2::Character::Feat, :count)
            expect(response).to have_http_status :not_found
          end
        end

        context 'for existing spell' do
          let(:request) {
            post :create, params: {
              character_id: user_character.id,
              spell_id: spell.id,
              charkeeper_access_token: access_token,
              spell: { level: 0 }
            }
          }

          it 'creates character spell', :aggregate_failures do
            expect { request }.to change(user_character.feats, :count).by(1)
            expect(response).to have_http_status :created
            expect(response.parsed_body['spell'].keys).to(
              contain_exactly('id', 'notes', 'spell', 'ready_to_use', 'value', 'kind', 'prepared_by')
            )
          end
        end

        context 'with a focus spell from another class' do
          let(:foreign_spell) { create :feat, :pathfinder2, origin: 4, origin_values: %w[uncommon ranger] }

          it 'rejects learning it in either spellbook', :aggregate_failures do
            %w[focus additional].each do |kind|
              expect do
                post :create, params: {
                  character_id: user_character.id, spell_id: foreign_spell.id, charkeeper_access_token: access_token,
                  spell: { level: 1, kind: kind }
                }
              end.not_to change(user_character.feats, :count)
              expect(response).to have_http_status :not_found
            end
          end
        end

        context 'with a spontaneous casting archetype' do
          let!(:user_character) do
            create :pathfinder2_character, user: user_session.user, data: { main_class: 'wizard', archetypes: { bard: 2 } }
          end

          it 'learns a repertoire spell at the selected rank', :aggregate_failures do
            post :create, params: {
              character_id: user_character.id, spell_id: spell.id, charkeeper_access_token: access_token,
              spell: { level: 2, kind: 'default', prepared_by: 'bard' }
            }

            expect(response).to have_http_status :created
            expect(response.parsed_body['spell']).to include(
              'prepared_by' => 'bard', 'ready_to_use' => true, 'value' => { '2' => { 'selected_count' => 1 } }
            )
          end
        end

        context 'with a ranger focus spell' do
          let!(:user_character) { create :pathfinder2_character, user: user_session.user }
          let(:focus_spell) { create :feat, :pathfinder2, origin: 4, origin_values: %w[uncommon ranger] }

          def learn_focus_spell
            post :create, params: {
              character_id: user_character.id, spell_id: focus_spell.id, charkeeper_access_token: access_token,
              spell: { level: 1, kind: 'focus' }
            }
          end

          before do
            user_character.update!(data: user_character.data.merge(main_class: 'ranger'))
          end

          it 'requires the feature that grants ranger focus casting', :aggregate_failures do
            expect { learn_focus_spell }.not_to change(user_character.feats, :count)
            expect(response).to have_http_status :not_found

            feature = create :feat, :pathfinder2, slug: 'initiate_warden', origin: 3
            create :character_feat, character: user_character, feat: feature, ready_to_use: true

            expect { learn_focus_spell }.to change(user_character.feats, :count).by(1)
            expect(response).to have_http_status :created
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
            character_id: 'unexisting', id: 'unexisting', charkeeper_access_token: access_token
          }

          expect(response).to have_http_status :not_found
        end
      end

      context 'for not user character' do
        it 'returns error' do
          patch :update, params: {
            character_id: character.id, id: 'unexisting', charkeeper_access_token: access_token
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
              charkeeper_access_token: access_token
            }
          }

          it 'does not update character spell' do
            request

            expect(response).to have_http_status :not_found
          end
        end

        context 'for existing spell' do
          let!(:character_spell) { create :character_feat, feat: spell, character: user_character }
          let(:request) {
            patch :update, params: {
              character_id: user_character.id,
              id: character_spell.id,
              charkeeper_access_token: access_token,
              spell: { notes: 'Notes' }
            }
          }

          it 'updates character spell', :aggregate_failures do
            request

            expect(character_spell.reload.notes).to eq 'Notes'
            expect(response).to have_http_status :ok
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
        context 'for unexisting spell' do
          let(:request) {
            delete :destroy, params: { character_id: user_character.id, id: 'unexisting', charkeeper_access_token: access_token }
          }

          it 'does not delete character spell', :aggregate_failures do
            expect { request }.not_to change(Pathfinder2::Character::Feat, :count)
            expect(response).to have_http_status :not_found
          end
        end

        context 'for existing spell' do
          let!(:character_spell) { create :character_feat, feat: spell, character: user_character }
          let(:request) {
            delete :destroy, params: {
              character_id: user_character.id, id: character_spell.id, charkeeper_access_token: access_token
            }
          }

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
