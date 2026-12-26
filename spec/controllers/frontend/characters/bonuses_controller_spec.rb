# frozen_string_literal: true

describe Frontend::Characters::BonusesController do
  let!(:user_session) { create :user_session }
  let(:access_token) { Authkeeper::GenerateTokenService.new.call(user_session: user_session)[:result] }
  let!(:character) { create :character, :daggerheart }
  let!(:user_character) { create :character, :daggerheart, user: user_session.user }

  describe 'GET#index' do
    context 'for logged users' do
      context 'for unexisting provider' do
        it 'returns error' do
          get :index, params: { character_id: user_character.id, provider: 'invalid', charkeeper_access_token: access_token }

          expect(response).to have_http_status :not_found
        end
      end

      context 'for invalid provider' do
        it 'returns error' do
          get :index, params: { character_id: user_character.id, provider: 'dnd5', charkeeper_access_token: access_token }

          expect(response).to have_http_status :not_found
        end
      end

      context 'for unexisting character' do
        it 'returns error' do
          get :index, params: { character_id: 'unexisting', provider: 'daggerheart', charkeeper_access_token: access_token }

          expect(response).to have_http_status :not_found
        end
      end

      context 'for not user character' do
        it 'returns error' do
          get :index, params: { character_id: character.id, provider: 'daggerheart', charkeeper_access_token: access_token }

          expect(response).to have_http_status :not_found
        end
      end

      context 'for user character' do
        before do
          create :character_bonus, bonusable: user_character
          create :character_bonus, bonusable: character
        end

        it 'returns data', :aggregate_failures do
          get :index, params: { character_id: user_character.id, provider: 'daggerheart', charkeeper_access_token: access_token }

          response_values = response.parsed_body.dig('bonuses', 0)

          expect(response).to have_http_status :ok
          expect(response.parsed_body['bonuses'].size).to eq 1
          expect(response_values.keys).to contain_exactly('id', 'value', 'dynamic_value', 'comment', 'enabled')
        end
      end
    end
  end

  describe 'POST#create' do
    context 'for logged users' do
      context 'for unexisting character' do
        it 'returns error' do
          post :create, params: { character_id: 'unexisting', provider: 'daggerheart', charkeeper_access_token: access_token }

          expect(response).to have_http_status :not_found
        end
      end

      context 'for not user character' do
        it 'returns error' do
          post :create, params: { character_id: character.id, provider: 'daggerheart', charkeeper_access_token: access_token }

          expect(response).to have_http_status :not_found
        end
      end

      context 'for user character' do
        context 'for invalid bonus' do
          let(:request) {
            post :create, params: {
              character_id: user_character.id,
              provider: 'daggerheart',
              bonus: { value: { health: 'abc' } },
              charkeeper_access_token: access_token
            }
          }

          it 'does not create character bonus', :aggregate_failures do
            expect { request }.not_to change(Character::Bonus, :count)
            expect(response).to have_http_status :unprocessable_content
          end
        end

        context 'for value bonus' do
          let(:request) {
            post :create, params: {
              character_id: user_character.id,
              provider: 'daggerheart',
              bonus: { value: { health_max: { type: 'add', value: 1 } }, comment: 'Comment' },
              charkeeper_access_token: access_token,
              version: '0.5.6'
            }
          }

          it 'creates character bonus', :aggregate_failures do
            expect { request }.to change(user_character.bonuses, :count).by(1)
            expect(response).to have_http_status :created
          end

          context 'for DC20' do
            let(:user_character) { create(:dc20_character, user: user_session.user) }
            let(:modifiers) do
              %w[
                save_advantages.mig save_advantages.agi save_advantages.int save_advantages.cha save_advantages.death
                health.death_threshold speed_modifier melee_damage jump spell_attack spell_check mana_spend_limit
                stamina_spend_limit death_save_bonus
              ].index_with { { 'type' => 'add', 'value' => '1' } }
            end

            it 'persists and applies the modifiers offered in the bonus editor', :aggregate_failures do
              post :create, params: {
                character_id: user_character.id, provider: 'dc20', version: '0.5.1',
                bonus: { comment: 'DC20', value: modifiers }, charkeeper_access_token: access_token
              }

              expect(response).to have_http_status :created
              expect(user_character.bonuses.sole.value).to eq modifiers
              sheet = Dc20::Character.find(user_character.id).decorator
              expect(sheet.save_advantages).to eq(%w[mig agi int cha death].index_with(1))
              expect(sheet.health['death_threshold']).to eq(-2)
              expect(sheet.speeds['ground']).to eq 6
              expect(sheet.spell_attack).to eq 4
              expect(sheet.spell_check).to eq 4
              expect(sheet.mana_spend_limit).to eq 3
              expect(sheet.stamina_spend_limit).to eq 3
              expect(sheet.jump).to eq 2
              expect(sheet.melee_damage).to eq 1
              expect(sheet.death_save_bonus).to eq 1
            end
          end

          context 'for pathfinder 2' do
            let(:request) {
              post :create, params: {
                character_id: user_character.id,
                provider: 'pathfinder2',
                bonus: { value: { str: { type: 'add', value: 1 } }, comment: 'Comment' },
                charkeeper_access_token: access_token,
                version: '0.4.20'
              }
            }

            before { user_character.update(type: 'Pathfinder2::Character') }

            it 'creates character bonus', :aggregate_failures do
              expect { request }.to change(user_character.bonuses, :count).by(1)
              expect(response).to have_http_status :created
            end
          end

          context 'for dnd 2024' do
            let(:request) {
              post :create, params: {
                character_id: user_character.id,
                provider: 'dnd2024',
                bonus: { value: { str: { type: 'add', value: 1 } }, comment: 'Comment' },
                charkeeper_access_token: access_token,
                version: '0.4.20'
              }
            }

            before { user_character.update(type: 'Dnd2024::Character') }

            it 'creates character bonus', :aggregate_failures do
              expect { request }.to change(user_character.bonuses, :count).by(1)
              expect(response).to have_http_status :created
            end
          end

          context 'for invalid version' do
            let(:request) {
              post :create, params: {
                character_id: user_character.id,
                provider: 'dnd2024',
                bonus: { value: { str: { type: 'add', value: 1 } }, comment: 'Comment' },
                charkeeper_access_token: access_token,
                version: '0.3.23'
              }
            }

            before { user_character.update(type: 'Dnd2024::Character') }

            it 'creates character bonus', :aggregate_failures do
              expect { request }.not_to change(user_character.bonuses, :count)
              expect(response).to have_http_status :unprocessable_content
            end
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
            character_id: 'unexisting',
            id: 'unexisting',
            provider: 'daggerheart',
            charkeeper_access_token: access_token
          }

          expect(response).to have_http_status :not_found
        end
      end

      context 'for not user character' do
        it 'returns error' do
          delete :destroy, params: {
            character_id: character.id,
            id: 'unexisting',
            provider: 'daggerheart',
            charkeeper_access_token: access_token
          }

          expect(response).to have_http_status :not_found
        end
      end

      context 'for user character' do
        context 'for unexisting bonus' do
          let(:request) {
            delete :destroy, params: {
              character_id: user_character.id,
              id: 'unexisting',
              provider: 'daggerheart',
              charkeeper_access_token: access_token
            }
          }

          it 'does not delete character bonus', :aggregate_failures do
            expect { request }.not_to change(Character::Bonus, :count)
            expect(response).to have_http_status :not_found
          end
        end

        context 'for existing item' do
          let!(:bonus) { create :character_bonus, bonusable: user_character }
          let(:request) {
            delete :destroy, params: {
              character_id: user_character.id,
              id: bonus.id,
              provider: 'daggerheart',
              charkeeper_access_token: access_token
            }
          }

          it 'deletes character item', :aggregate_failures do
            expect { request }.to change(user_character.bonuses, :count).by(-1)
            expect(response).to have_http_status :ok
            expect(response.parsed_body).to eq({ 'result' => 'ok' })
          end
        end
      end
    end
  end
end
