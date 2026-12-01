# frozen_string_literal: true

describe Frontend::BotsController do
  let!(:user_session) { create :user_session }
  let(:access_token) { Authkeeper::GenerateTokenService.new.call(user_session: user_session)[:result] }

  describe 'POST#create' do
    context 'for logged users' do
      let(:request) { post :create, params: { value: value, charkeeper_access_token: access_token } }

      context 'for invalid command' do
        let(:value) { '/rolld 20' }

        it 'returns errors messages', :aggregate_failures do
          request

          expect(response.parsed_body[:errors]).to eq(['Invalid command'])
          expect(response).to have_http_status :ok
        end
      end

      context 'for valid params' do
        let(:value) { '/roll d20' }

        it 'returns result', :aggregate_failures do
          request

          expect(response.parsed_body[:result].include?('Броски: d20')).to be_truthy
          expect(response.parsed_body[:errors]).to be_nil
          expect(response).to have_http_status :ok
        end
      end

      context 'for structured roll params' do
        let(:request) { post :create, params: { values: ['/roll d6 2'], charkeeper_access_token: access_token } }

        it 'returns structured result', :aggregate_failures do
          request

          result = response.parsed_body.dig('result', 0, 'result')
          expect(result['rolls'].map(&:first)).to eq(%w[d6 2])
          expect(result['total']).to be_between(3, 8)
          expect(response).to have_http_status :ok
        end
      end

      context 'for a structured character command' do
        let(:request) { post :create, params: { values: ['/check attr empty'], charkeeper_access_token: access_token } }

        it 'returns an invalid command error' do
          request

          expect(response.parsed_body.dig('result', 0, 'errors')).to eq(['Invalid command'])
        end
      end
    end
  end
end
