# frozen_string_literal: true

describe Web::CharactersController do
  let!(:user_session) { create :user_session }
  let(:access_token) { Authkeeper::GenerateTokenService.new.call(user_session: user_session)[:result] }

  describe 'GET#show' do
    context 'for a PDF character sheet' do
      let(:character) { create :character, :daggerheart, user: user_session.user }

      it 'opens the sheet inline when requested', :aggregate_failures do
        get :show, params: { id: character.id, format: :pdf, inline: '1' }

        expect(response.media_type).to eq 'application/pdf'
        expect(response.headers['Content-Disposition']).to start_with('inline;')
        expect(response.body).to start_with('%PDF')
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
