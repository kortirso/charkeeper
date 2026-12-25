# frozen_string_literal: true

describe Frontend::Dc20::Characters::SummonsController do
  let!(:user_session) { create :user_session }
  let(:access_token) { Authkeeper::GenerateTokenService.new.call(user_session: user_session)[:result] }
  let!(:user_character) { create :dc20_character, user: user_session.user }

  describe 'GET#index' do
    context 'for logged users' do
      context 'for unexisting character' do
        it 'returns error' do
          get :index, params: { character_id: 'unexisting', charkeeper_access_token: access_token }

          expect(response).to have_http_status :not_found
        end
      end

      context 'for user character' do
        context 'without wild_forms' do
          it 'returns data', :aggregate_failures do
            get :index, params: { character_id: user_character.id, charkeeper_access_token: access_token }

            expect(response).to have_http_status :ok
            expect(response.parsed_body['summons'].size).to eq 0
          end
        end

        context 'with summons' do
          before { create :dc20_summon, parent: user_character }

          it 'returns data', :aggregate_failures do
            get :index, params: { character_id: user_character.id, charkeeper_access_token: access_token }

            expect(response).to have_http_status :ok
            expect(response.parsed_body['summons'].size).to eq 1
          end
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

      context 'for user character' do
        context 'with invalid params' do
          let(:request) {
            post :create, params: {
              character_id: user_character.id, summon: { name: '', kind: 'undead' }, charkeeper_access_token: access_token
            }
          }

          it 'returns error', :aggregate_failures do
            expect { request }.not_to change(Dc20::Summon, :count)
            expect(response).to have_http_status :unprocessable_content
          end
        end

        context 'with valid params' do
          let(:request) {
            post :create, params: {
              character_id: user_character.id, summon: { name: 'Form', kind: 'undead' }, charkeeper_access_token: access_token
            }
          }

          it 'creates wild form', :aggregate_failures do
            expect { request }.to change(Dc20::Summon, :count).by(1)
            expect(response).to have_http_status :created
          end
        end
      end
    end
  end

  describe 'managing summons' do
    let(:summon) { create :dc20_summon, parent: user_character, user: user_session.user }

    def update_summon(payload)
      patch :update, params: {
        character_id: user_character.id, id: summon.id, charkeeper_access_token: access_token, summon: payload
      }, as: :json
    end

    it 'uses half the current speed for an earth elemental’s burrow speed', :aggregate_failures do
      creature = Dc20::Summon.find(summon.id)
      creature.data.kind = 'earth_elemental'
      creature.data.ancestry_features = { 'summon_speed_increase' => 1 }
      creature.save!
      update_summon(operation: 'summon')
      get :index, params: { character_id: user_character.id, charkeeper_access_token: access_token }

      expect(response).to have_http_status :ok
      stats = response.parsed_body.dig('summons', 0, 'instances', 0, 'stats')
      expect(stats).to include('speed' => 7, 'burrow_speed' => 3)
    end

    it 'saves common and type-specific traits and calculates the starting health', :aggregate_failures do
      traits = { 'summon_health' => 2, 'summon_undead_darkvision' => 1 }
      post :create, params: {
        character_id: user_character.id, charkeeper_access_token: access_token,
        summon: { name: 'Ghoul', kind: 'undead', ancestry_features: traits }
      }, as: :json

      expect(response).to have_http_status :created
      expect(response.parsed_body.fetch('summon')).to include('instances' => [], 'max_health' => 5)
      expect(response.parsed_body.dig('summon', 'data', 'ancestry_features')).to eq(traits)
    end

    it 'rejects traits belonging to another type or repeated unique traits', :aggregate_failures do
      update_summon(operation: 'edit', name: 'Ghoul', ancestry_features: { summon_beast_darkvision: 1 })
      expect(response).to have_http_status :unprocessable_content

      update_summon(operation: 'edit', name: 'Ghoul', ancestry_features: { summon_undead_darkvision: 2 })
      expect(response).to have_http_status :unprocessable_content
    end

    it 'tracks health separately and removes a creature when it reaches zero', :aggregate_failures do
      update_summon(operation: 'summon')
      update_summon(operation: 'summon')
      expect(response).to have_http_status :ok

      first, second = response.parsed_body.dig('summon', 'instances')
      expect(first).to include('current' => 3, 'max' => 3)
      expect(first['id']).not_to eq(second['id'])

      update_summon(operation: 'damage', instance_id: first['id'])
      expect(response.parsed_body.dig('summon', 'instances').pluck('current')).to eq([2, 3])
      update_summon(operation: 'heal', instance_id: first['id'])
      expect(response.parsed_body.dig('summon', 'instances').pluck('current')).to eq([3, 3])
      3.times { update_summon(operation: 'damage', instance_id: first['id']) }
      expect(Dc20::Summon.find(summon.id).instances).to eq([second.except('stats', 'base_traits')])

      update_summon(operation: 'dismiss', instance_id: second['id'])
      expect(Dc20::Summon.find(summon.id).instances).to be_empty
    end

    it 'uses the updated template for new creatures and preserves active health', :aggregate_failures do
      update_summon(operation: 'summon')
      traits = { 'summon_health' => 1, 'summon_undead_darkvision' => 1 }
      update_summon(operation: 'edit', name: 'Ghoul', ancestry_features: traits)
      expect(response).to have_http_status :ok
      expect(response.parsed_body.fetch('summon')).to include('name' => 'Ghoul', 'max_health' => 4)

      update_summon(operation: 'summon')
      active = Dc20::Summon.find(summon.id).instances
      expect(active.pluck('current')).to eq([3, 4])
      expect(active.pluck('ancestry_features')).to eq([{ 'keen_senses' => 2 }, traits])
    end

    it 'returns decorated stats, roll modifiers and base traits for active creatures', :aggregate_failures do
      traits = {
        summon_agility_increase: 1, summon_agility_mastery: 1, summon_pd_defensive: 1,
        summon_speed_increase: 2, summon_distant_link: 1, summon_damage: 1
      }
      update_summon(operation: 'edit', name: 'Ghoul', ancestry_features: traits)
      update_summon(operation: 'summon')
      get :index, params: { character_id: user_character.id, charkeeper_access_token: access_token }

      expect(response).to have_http_status :ok
      active = response.parsed_body.dig('summons', 0, 'instances', 0)
      owner = Dc20::Character.find(user_character.id).decorator
      prime = owner.modified_abilities.fetch('prime')
      expect(active.fetch('stats')).to include(
        'agi' => prime, 'prime' => prime, 'precision_defense' => owner.save_dc,
        'area_defense' => 8 + prime + owner.combat_mastery, 'speed' => 9
      )
      expect(active.dig('stats', 'check_bonuses')).to include('agi' => prime + owner.combat_mastery, 'prime' => prime)
      descriptions = active.fetch('base_traits').map { |trait| trait.dig('description', 'en') }
      expect(descriptions).to include(
        a_string_including('100 spaces'), a_string_including('2 damage'), a_string_including('umbral')
      )
    end
  end
end
