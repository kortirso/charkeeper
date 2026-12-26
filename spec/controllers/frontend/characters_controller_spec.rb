# frozen_string_literal: true

describe Frontend::CharactersController do
  let!(:user_session) { create :user_session }
  let(:access_token) { Authkeeper::GenerateTokenService.new.call(user_session: user_session)[:result] }

  context 'with a DC20 character from a previous ruleset' do
    let(:legacy) do
      {
        level: 4, main_class: 'barbarian', ancestries: ['beastborn'], conditions_v2: { invisible: 1 },
        trade_knowledge: { 'Herbalism' => 'int' }, skill_levels: { animal: 2 },
        combat_expertise: %w[weapon light_shield heavy_shield], stamina_points: { current: 8 }
      }
    end
    let!(:character) { create(:dc20_character, user: user_session.user, data: legacy) }

    it 'lists the parent without its wild forms or summons' do
      create(:dc20_wild_form, parent: character, user: user_session.user)
      create(:dc20_summon, parent: character, user: user_session.user)
      get :index, params: { charkeeper_access_token: access_token }

      expect(response.parsed_body['characters']).to contain_exactly(
        include('provider' => 'dc20', 'id' => character.id, 'level' => 4, 'ancestries' => ['beastborn'])
      )
    end

    it 'reads legacy shield training and excess resources without migrating the character', :aggregate_failures do
      get :show, params: { id: character.id, charkeeper_access_token: access_token }

      sheet = response.parsed_body.fetch('character')
      expect(sheet['combat_expertise']).to eq %w[weapon shield]
      expect(sheet['stamina_points']).to include('current' => 8, 'max' => 3)
      expect(sheet['save_bonuses']).to eq Dc20::CharacterData::BASE_SAVES
      expect(Character.where(id: character.id).pick(:data)).to eq legacy.deep_stringify_keys
    end

    it 'uses the current skill and condition catalogs on cold and warm reads', :aggregate_failures do
      cache = ActiveSupport::Cache::MemoryStore.new
      allow(Rails).to receive(:cache).and_return(cache)
      sheets = Array.new(2) do
        get :show, params: { id: character.id, charkeeper_access_token: access_token }
        response.parsed_body.fetch('character')
      end

      expect(cache.exist?('dc20/skills/1.0.0')).to be true
      expect(cache.exist?('dc20/conditions/1.0.0')).to be true
      expect(sheets.first).to eq sheets.last
      expect(sheets.first['skills'].pluck('slug')).to match_array(Dc20::Character.skills.keys)
      expect(sheets.first['trades'].pluck('name')).to include('Herbalism')
      expect(Character.where(id: character.id).pick(:data)).to eq legacy.deep_stringify_keys
    end
  end

  describe 'GET#index' do
    context 'for logged users' do
      before do
        create :character, user: user_session.user
      end

      it 'returns data', :aggregate_failures do
        get :index, params: { charkeeper_access_token: access_token }

        response_values = response.parsed_body.dig('characters', 0)

        expect(response).to have_http_status :ok
        expect(response.parsed_body['characters'].size).to eq 1
        expect(response_values.keys).to contain_exactly(
          'id', 'name', 'level', 'race', 'subrace', 'classes', 'provider', 'avatar'
        )
      end
    end
  end

  describe 'GET#show' do
    context 'for logged users' do
      context 'for not existing character' do
        it 'returns error', :aggregate_failures do
          get :show, params: { id: 'unexisting', charkeeper_access_token: access_token }

          expect(response).to have_http_status :not_found
          expect(response.parsed_body['errors']).to eq(['Запись не найдена'])
        end
      end

      context 'for dnd5' do
        let!(:character) { create :character, user: user_session.user }

        it 'returns data', :aggregate_failures do
          get :show, params: { id: character.id, charkeeper_access_token: access_token }

          expect(response).to have_http_status :ok
          expect(response.parsed_body.dig('character', 'id')).to eq character.id
        end

        context 'with a personal ability' do
          let!(:personal_feat) {
            create(
              :feat,
              :dnd5,
              origin: Dnd5::Feat.origins.fetch('character'),
              origin_value: character.id,
              kind: 'static',
              title: { en: 'Personal ability', ru: 'Personal ability' },
              description: { en: 'Raw **Markdown**', ru: 'Raw **Markdown**' }
            )
          }

          before { create :character_feat, character: character, feat: personal_feat, ready_to_use: true }

          it 'returns raw Markdown for editing' do
            get :show, params: { id: character.id, charkeeper_access_token: access_token }

            personal_feature = response.parsed_body
              .dig('character', 'features')
              .find { |feature| feature['title'] == 'Personal ability' }

            expect(personal_feature).to include('origin' => 'character', 'raw' => 'Raw **Markdown**')
          end
        end

        context 'when only_head param is present' do
          it 'returns only head', :aggregate_failures do
            get :show, params: { id: character.id, charkeeper_access_token: access_token, only_head: true }

            expect(response).to have_http_status :ok
            expect(response.parsed_body.dig('character', 'id')).to be_nil
            expect(response.parsed_body['result']).to eq 'ok'
          end
        end

        context 'when only param is present' do
          it 'returns only specific attributes', :aggregate_failures do
            get :show, params: { id: character.id, charkeeper_access_token: access_token, only: 'id,name' }

            expect(response).to have_http_status :ok
            expect(response.parsed_body['character'].keys).to contain_exactly('id', 'name')
          end
        end
      end

      context 'for dnd2024' do
        let!(:character) { create :dnd2024_character, user: user_session.user }

        it 'returns data' do
          get :show, params: { id: character.id, charkeeper_access_token: access_token }

          expect(response).to have_http_status :ok
        end

        context 'for not user character' do
          let!(:another_character) { create :dnd2024_character }

          it 'returns error' do
            get :show, params: { id: another_character.id, charkeeper_access_token: access_token }

            expect(response).to have_http_status :not_found
          end

          context 'when user is admin' do
            before { user_session.user.update!(admin: true) }

            it 'returns data' do
              get :show, params: { id: another_character.id, charkeeper_access_token: access_token }

              expect(response).to have_http_status :ok
            end
          end
        end
      end

      context 'for pathfinder 2' do
        let!(:character) { create :pathfinder2_character, user: user_session.user }

        it 'returns data' do
          get :show, params: { id: character.id, charkeeper_access_token: access_token }

          expect(response).to have_http_status :ok
        end
      end

      context 'for daggerheart' do
        let!(:character) { create :character, :daggerheart, user: user_session.user }

        it 'returns data' do
          get :show, params: { id: character.id, charkeeper_access_token: access_token }

          expect(response).to have_http_status :ok
        end
      end

      context 'for dc20' do
        let!(:character) { create :dc20_character, user: user_session.user }

        it 'returns features without learned spells', :aggregate_failures do
          maneuver = Dc20::Feat.create!(slug: 'trip', origin: Dc20::Feat::MANEUVER_ORIGIN, kind: 'static')
          spell = Dc20::Feat.create!(
            slug: 'absorb_elements', origin: Dc20::Feat::SPELL_ORIGIN, origin_value: 'elemental', kind: 'static'
          )
          create :character_feat, character: character, feat: maneuver
          create :character_feat, character: character, feat: spell

          get :show, params: { id: character.id, charkeeper_access_token: access_token }

          expect(response).to have_http_status :ok
          expect(response.parsed_body.dig('character', 'features').pluck('slug')).to contain_exactly(maneuver.slug)
        end
      end

      context 'for cosmere' do
        let!(:character) { create :character, :cosmere, user: user_session.user }

        it 'returns data' do
          get :show, params: { id: character.id, charkeeper_access_token: access_token }

          expect(response).to have_http_status :ok
        end
      end

      context 'for fate' do
        let!(:character) { create :character, :fate, user: user_session.user }

        it 'returns data' do
          get :show, params: { id: character.id, charkeeper_access_token: access_token }

          expect(response).to have_http_status :ok
        end
      end
    end
  end

  describe 'DELETE#destroy' do
    context 'for logged users' do
      let!(:character) { create :character }

      context 'for existing character' do
        let(:request) { delete :destroy, params: { id: character.id, charkeeper_access_token: access_token } }

        context 'for user character' do
          before { character.update!(user: user_session.user) }

          it 'destroys character', :aggregate_failures do
            expect { request }.to change(Character, :count).by(-1)
            expect(Character.find_by(id: character.id)).to be_nil
          end
        end

        context 'for not user character' do
          it 'does not destroy any character' do
            expect { request }.not_to change(Character, :count)
          end
        end
      end

      context 'for not existing character' do
        let(:request) { delete :destroy, params: { id: 'unexisting', charkeeper_access_token: access_token } }

        it 'does not destroy any character' do
          expect { request }.not_to change(Character, :count)
        end
      end
    end
  end
end
