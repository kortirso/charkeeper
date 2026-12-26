# frozen_string_literal: true

describe Frontend::Dc20::CharactersController do
  let!(:user_session) { create :user_session }
  let(:access_token) { Authkeeper::GenerateTokenService.new.call(user_session: user_session)[:result] }

  describe 'POST#create' do
    context 'for logged users' do
      let(:request) {
        post :create, params: {
          character: {
            name: 'Грундар', main_class: 'cleric', default_ancestry: 'elf'
          }, charkeeper_access_token: access_token
        }
      }

      it 'creates character', :aggregate_failures do
        expect { request }.to change(user_session.user.characters, :count).by(1)
        expect(response).to have_http_status :created
        data = user_session.user.characters.last.data
        expect(data.guide_step).to eq 1
        expect(data.skill_points).to eq 4
      end

      context 'for invalid request' do
        let(:request) {
          post :create, params: {
            character: {
              name: 'Грундар', main_class: 'zephyr', default_ancestry: 'elf'
            }, charkeeper_access_token: access_token
          }
        }

        it 'returns error', :aggregate_failures do
          expect { request }.not_to change(Character, :count)
          expect(response).to have_http_status :unprocessable_content
          expect(response.parsed_body['errors']).not_to be_nil
        end
      end
    end
  end

  describe 'PATCH#update' do
    let(:character) { Dc20::Character.find(create(:dc20_character, user: user_session.user).id) }
    let(:wild_form) { create :dc20_wild_form, parent: character, user: user_session.user }

    it 'spends Save Points on individual saves and returns combat values', :aggregate_failures do
      patch :update, params: {
        id: character.id, character: { save_bonuses: { agi: 2, mig: 1, int: 0, cha: 0 } },
        charkeeper_access_token: access_token
      }, as: :json

      expect(response).to have_http_status :ok
      sheet = response.parsed_body.fetch('character')
      expect(sheet).to include('save_points' => 0, 'starting_movement' => 3, 'stamina_spend_limit' => 2, 'tier' => 1)
      expect(sheet.fetch('attribute_saves')).to eq('mig' => 4, 'agi' => 5, 'int' => 3, 'cha' => 3)
      expect(sheet.dig('grit_points', 'max')).to eq 0
      expect(sheet.keys & %w[physical_save mental_save initiative]).to be_empty
      expect(character.reload.data.save_bonuses['agi']).to eq 2
    end

    it 'marks active wild form traits and returns their selected counts', :aggregate_failures do
      trait = Dc20::Feat.create!(
        slug: 'keen_senses', title: { en: 'Keen Senses' }, description: { en: 'Keen senses.' },
        origin: 'ancestry', origin_value: 'beastborn', kind: 'static'
      )
      wild_form.feats.create!(feat: trait)

      patch :update, params: {
        id: character.id, character: { wild_form: wild_form.id, reduced_cost: true },
        charkeeper_access_token: access_token, version: '0.5.19'
      }, as: :json

      expect(response).to have_http_status :ok
      expect(response.parsed_body.dig('character', 'features')).to include(
        a_hash_including('slug' => trait.slug, 'origin' => 'ancestry', 'wild_form' => true, 'amount' => 2)
      )
    end

    it 'returns to natural form from a previously selected wild form', :aggregate_failures do
      character.update!(data: character.data.attributes.merge('wild_form' => wild_form.id))

      patch :update, params: {
        id: character.id, character: { wild_form: nil }, charkeeper_access_token: access_token, version: '0.5.19'
      }, as: :json

      expect(response).to have_http_status :ok
      expect(response.parsed_body.dig('character', 'wild_form')).to be_nil
      expect(character.reload.data.wild_form).to be_nil
    end

    it 'rejects selection of a deleted wild form', :aggregate_failures do
      form_id = wild_form.id
      wild_form.destroy!

      patch :update, params: {
        id: character.id, character: { wild_form: form_id }, charkeeper_access_token: access_token, version: '0.5.19'
      }, as: :json

      expect(response).to have_http_status :unprocessable_content
      expect(character.reload.data.wild_form).to be_nil
    end

    it 'clears the last manual resistance', :aggregate_failures do
      character.update!(data: character.data.attributes.merge('resistances' => [%w[fire resist half]]))

      patch :update, params: {
        id: character.id, character: { resistances: [] }, charkeeper_access_token: access_token, version: '0.5.19'
      }, as: :json

      expect(response).to have_http_status :ok
      expect(character.reload.data.resistances).to eq([])
    end
  end
end
