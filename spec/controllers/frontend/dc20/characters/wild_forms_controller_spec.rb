# frozen_string_literal: true

describe Frontend::Dc20::Characters::WildFormsController do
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
            expect(response.parsed_body['wild_forms'].size).to eq 0
          end
        end

        context 'with wild_forms' do
          before { create :dc20_wild_form, parent: user_character }

          it 'returns data', :aggregate_failures do
            get :index, params: { character_id: user_character.id, charkeeper_access_token: access_token }

            expect(response).to have_http_status :ok
            expect(response.parsed_body['wild_forms'].size).to eq 1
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
              character_id: user_character.id, wild_form: { name: '' }, charkeeper_access_token: access_token
            }
          }

          it 'returns error', :aggregate_failures do
            expect { request }.not_to change(Dc20::WildForm, :count)
            expect(response).to have_http_status :unprocessable_content
          end
        end

        context 'with valid params' do
          let(:request) {
            post :create, params: {
              character_id: user_character.id, wild_form: { name: 'Form' }, charkeeper_access_token: access_token
            }
          }

          it 'creates wild form', :aggregate_failures do
            expect { request }.to change(Dc20::WildForm, :count).by(1)
            expect(response).to have_http_status :created
          end
        end
      end
    end
  end

  describe 'editing wild forms' do
    let(:trait) do
      Dc20::Feat.create!(
        slug: 'keen_senses', title: { en: 'Keen Senses' }, description: { en: 'Keen senses.' },
        origin: 'ancestry', origin_value: 'beastborn', kind: 'static', info: { multiple: true }
      )
    end
    let(:wild_form) { create :dc20_wild_form, parent: user_character, user: user_session.user }

    it 'creates a form with its selected traits in one request', :aggregate_failures do
      post :create, params: {
        character_id: user_character.id, charkeeper_access_token: access_token,
        wild_form: { name: 'Form', ancestry_features: { trait.slug => 2 } }
      }, as: :json

      expect(response).to have_http_status :created
      form = response.parsed_body.fetch('wild_form')
      expect(form.dig('data', 'ancestry_features')).to eq('natural_weapon' => 1, trait.slug => 2)
      expect(Dc20::WildForm.find(form.fetch('id')).feats.pluck(:feat_id)).to include(trait.id)
    end

    it 'returns the saved name and traits after editing', :aggregate_failures do
      patch :update, params: {
        character_id: user_character.id, id: wild_form.id, charkeeper_access_token: access_token,
        wild_form: { name: 'Renamed', ancestry_features: { trait.slug => 3 } }
      }, as: :json

      expect(response).to have_http_status :ok
      form = response.parsed_body.fetch('wild_form')
      expect(form.fetch('name')).to eq('Renamed')
      expect(form.dig('data', 'ancestry_features')).to eq('natural_weapon' => 1, trait.slug => 3)
    end

    it 'deletes an inactive form', :aggregate_failures do
      delete :destroy, params: {
        character_id: user_character.id, id: wild_form.id, charkeeper_access_token: access_token
      }

      expect(response).to have_http_status :ok
      expect(Dc20::WildForm.exists?(wild_form.id)).to be false
    end

    it 'returns the character to natural form when deleting the active form', :aggregate_failures do
      character = Dc20::Character.find(user_character.id)
      character.update!(data: character.data.attributes.merge('wild_form' => wild_form.id))

      delete :destroy, params: {
        character_id: character.id, id: wild_form.id, charkeeper_access_token: access_token
      }

      expect(response).to have_http_status :ok
      expect(character.reload.data.wild_form).to be_nil
      expect(Dc20::WildForm.exists?(wild_form.id)).to be false
    end
  end
end
