# frozen_string_literal: true

describe Frontend::Dc20::Characters::TalentsController do
  let!(:user_session) { create :user_session }
  let(:access_token) { Authkeeper::GenerateTokenService.new.call(user_session: user_session)[:result] }
  let!(:user_character) do
    CharactersContext::Dc20::CreateCommand.new.call(
      user: user_session.user, name: 'name', main_class: 'commander', default_ancestry: 'human'
    )[:result]
  end

  describe 'POST#create' do
    let(:credentials) { { character_id: user_character.id, charkeeper_access_token: access_token } }

    before do
      user_character.data.talent_points = 2
      user_character.save!
    end

    it 'keeps the two Spell Scholar selections visible and rejects another purchase', :aggregate_failures do
      scholar = create(:dc20_talent, :spell_scholar)
      params = credentials.merge(talent_id: scholar.id)
      post :create, params: params.merge(picks: %w[arcane elemental])
      expect(response).to have_http_status :unprocessable_content
      [%w[arcane], %w[elemental invocation]].each do |picks|
        post :create, params: params.merge(picks: picks)
        expect(response).to have_http_status :ok
      end

      get :index, params: credentials
      row = response.parsed_body['talents'].find { |item| item['id'] == scholar.id }
      expect(row).to include('available' => false, 'selected' => true)
      expect(row['history'].size).to eq 2
      post :create, params: params.merge(picks: %w[primal], additional: true)
      expect(response).to have_http_status :unprocessable_content
      expect(user_character.reload.decorator(simple: true).remaining_talents).to eq 0
    end

    it 'rejects a class master feature sent directly at level one', :aggregate_failures do
      talent = create(:dc20_talent, :novice_multiclass)
      master = create(:dc20_feat, slug: 'master_monk', origin_value: 'monk', level: 9)
      post :create, params: credentials.merge(talent_id: talent.id, talent_feature_id: master.id)
      expect(response).to have_http_status :unprocessable_content
      expect(user_character.reload.decorator(simple: true).remaining_talents).to eq 2
      expect(user_character.feats.exists?(feat: master)).to be false
    end
  end

  describe 'GET#index' do
    context 'for logged users' do
      context 'for unexisting character' do
        it 'returns error' do
          get :index, params: { character_id: 'unexisting', charkeeper_access_token: access_token }

          expect(response).to have_http_status :not_found
        end
      end

      context 'for user character' do
        let!(:feat) { create(:dc20_talent) }

        context 'without feats' do
          it 'returns data', :aggregate_failures do
            get :index, params: { character_id: user_character.id, charkeeper_access_token: access_token }

            response_values = response.parsed_body.dig('talents', 0)

            expect(response).to have_http_status :ok
            expect(response.parsed_body['talents'].size).to eq 1
            expect(response_values['selected']).to be_falsy
          end
        end

        context 'with feats' do
          before do
            create :character_feat, feat: feat, character: user_character

            user_character.data.selected_talents = { feat.id => 1 }
            user_character.save
          end

          it 'returns data', :aggregate_failures do
            get :index, params: { character_id: user_character.id, charkeeper_access_token: access_token }

            response_values = response.parsed_body.dig('talents', 0)

            expect(response).to have_http_status :ok
            expect(response.parsed_body['talents'].size).to eq 1
            expect(response_values['selected']).to be_truthy
          end
        end
      end
    end
  end
end
