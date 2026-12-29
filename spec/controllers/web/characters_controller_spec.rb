# frozen_string_literal: true

describe Web::CharactersController do
  let!(:user_session) { create :user_session }
  let(:access_token) { Authkeeper::GenerateTokenService.new.call(user_session: user_session)[:result] }

  describe 'GET#show' do
    let(:versions) { [nil, 'v1', 'v2'] }

    %i[nimble cthulhu7 fate].each do |provider|
      it "serves the #{provider} sheet even on a legacy link", :aggregate_failures do
        character = provider == :nimble ? create(:nimble_character) : create(:character, provider)
        versions.each do |version|
          get :show, params: { id: character.id, format: :pdf, version: version, inline: '1' }

          expect(response.media_type).to eq 'application/pdf'
          expect(CombinePDF.parse(response.body).pages.size).to eq 1
        end
      end
    end

    context 'for a Cosmere character sheet' do
      it 'uses the new overview by default and preserves the original template', :aggregate_failures do
        character = Character.find(create(:character, :cosmere).id)
        character.data.assign_attributes(path: 'scholar', ancestry: 'human')
        character.save!

        get :show, params: { id: character.id, format: :pdf }
        expect(CombinePDF.parse(response.body).pages.size).to eq 1

        get :show, params: { id: character.id, format: :pdf, version: 'v1' }
        expect(CombinePDF.parse(response.body).pages.size).to be > 1
      end
    end

    context 'for D&D character sheets' do
      it 'serves the new PDF for both editions on existing links', :aggregate_failures do
        [create(:character, :bard), create(:dnd2024_character)].each do |character|
          get :show, params: { id: character.id, format: :pdf }

          expect(response.media_type).to eq 'application/pdf'
          expect(CombinePDF.parse(response.body).pages.size).to eq 1
        end
      end

      it 'retains the original PDF when v1 is requested' do
        character = Character.find(create(:dnd2024_character).id)
        character.data.hit_dice = { '6' => 0, '8' => 4, '10' => 0, '12' => 0 }
        character.save!

        get :show, params: { id: character.id, format: :pdf, version: 'v1' }

        expect(CombinePDF.parse(response.body).pages.size).to be > 1
      end
    end

    context 'for a DC20 character sheet' do
      let(:character) { create(:dc20_character) }

      it 'serves the compact overview on public links and preserves the original PDF', :aggregate_failures do
        get :show, params: { id: character.id, format: :pdf, inline: '1' }

        expect(response.media_type).to eq 'application/pdf'
        expect(CombinePDF.parse(response.body).pages.size).to eq 1

        get :show, params: { id: character.id, format: :pdf, version: 'v1' }

        expect(CombinePDF.parse(response.body).pages.size).to eq 3
      end
    end

    context 'for a Pathfinder 2e PDF' do
      let(:character) { create :pathfinder2_character, user: user_session.user }

      it 'opens the new sheet on existing public links', :aggregate_failures do
        get :show, params: { id: character.id, format: :pdf, inline: '1' }

        expect(response.media_type).to eq 'application/pdf'
        expect(response.headers['Content-Disposition']).to start_with('inline;')
        expect(CombinePDF.parse(response.body).pages.size).to eq 1
      end

      it 'still serves the old sheet on explicit request' do
        get :show, params: { id: character.id, format: :pdf, version: 'v1' }

        expect(CombinePDF.parse(response.body).pages.size).to be > 1
      end
    end

    context 'for a Daggerheart character sheet' do
      let(:character) { create :character, :daggerheart, user: user_session.user }

      it 'opens the sheet inline when requested', :aggregate_failures do
        get :show, params: { id: character.id, format: :pdf, inline: '1' }

        expect(response.media_type).to eq 'application/pdf'
        expect(response.headers['Content-Disposition']).to start_with('inline;')
        expect(CombinePDF.parse(response.body).pages.size).to eq 1
      end

      it 'keeps the original sheet available' do
        get :show, params: { id: character.id, format: :pdf, version: 'v1' }

        expect(CombinePDF.parse(response.body).pages.size).to be > 1
      end

      it 'keeps existing links as downloads' do
        get :show, params: { id: character.id, format: :pdf }

        expect(response.headers['Content-Disposition']).to start_with('attachment;')
      end
    end

    context 'for logged users' do
      context 'for not existing character' do
        it 'returns error' do
          get :show, params: { id: 'unexisting', charkeeper_access_token: access_token, format: :json }

          expect(response).to have_http_status :not_found
        end
      end

      context 'for daggerheart' do
        let!(:character) { create :character, :daggerheart, user: user_session.user }

        it 'returns data' do
          get :show, params: { id: character.id, charkeeper_access_token: access_token, format: :json }

          expect(response).to have_http_status :ok
        end
      end
    end
  end
end
