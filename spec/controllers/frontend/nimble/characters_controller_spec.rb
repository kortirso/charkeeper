# frozen_string_literal: true

describe Frontend::Nimble::CharactersController do
  let!(:user_session) { create :user_session }
  let(:access_token) { Authkeeper::GenerateTokenService.new.call(user_session: user_session)[:result] }

  describe 'POST#create' do
    context 'for logged users' do
      let(:request) {
        post :create, params: {
          character: {
            name: 'Грундар', ancestry: 'human', main_class: 'zephyr', size: 'medium'
          }, charkeeper_access_token: access_token
        }
      }

      it 'creates character', :aggregate_failures do
        expect { request }.to change(user_session.user.characters, :count).by(1)
        expect(response).to have_http_status :created
      end

      context 'for invalid request' do
        let(:request) {
          post :create, params: {
            character: {
              name: 'Грундар', ancestry: '', main_class: 'zephyr', size: 'medium'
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
    let!(:character) do
      create :nimble_character, user: user_session.user, data: {
        level: 2, ancestry: 'human', main_class: 'stormshifter', size: 'medium'
      }
    end

    def update_character(**attributes)
      patch :update, params: { id: character.id, character: attributes, charkeeper_access_token: access_token }
    end

    it 'persists and returns both shield blocking modes', :aggregate_failures do
      [true, false].each do |separate_shield|
        update_character(separate_shield: separate_shield)

        expect(response).to have_http_status :ok
        expect(response.parsed_body.dig('character', 'separate_shield')).to be(separate_shield)
        expect(character.reload.data.separate_shield).to be(separate_shield)
      end
    end

    it 'awards eligible subclass features when the subclass is selected after level 3', :aggregate_failures do
      character.update!(data: character.reload.data.attributes.merge('level' => 7))
      subclass_feature = Nimble::Feat.create!(
        slug: 'nimble_spec_subclass_feature', kind: :static, origin: :subclass,
        origin_value: 'sky_and_storm', conditions: { level: 3 }
      )

      update_character(subclass: 'sky_storm')

      expect(response).to have_http_status :ok
      expect(character.reload.data.subclass).to eq 'sky_storm'
      expect(character.feats.exists?(feat: subclass_feature)).to be(true)
    end

    it 'persists mana, languages and a learned spell in the updated sheet', :aggregate_failures do
      spell = Nimble::Feat.create!(
        title: { en: 'Practice spell' }, description: { en: 'Practice.' }, slug: 'nimble_spec_spell',
        origin: :utility_spell, origin_value: 'ice', kind: :static, info: { level: 0 }
      )

      update_character(mana_spent: 1, languages: %w[common Custom], learned_spells: { ice: [spell.slug] })
      expect(response).to have_http_status :ok

      sheet = response.parsed_body.fetch('character')
      expect(sheet.values_at('mana_spent', 'languages')).to eq [1, %w[common Custom]]
      expect(sheet.fetch('spells')).to include(a_hash_including('slug' => spell.slug, 'origin' => 'utility_spell'))
    end
  end
end
