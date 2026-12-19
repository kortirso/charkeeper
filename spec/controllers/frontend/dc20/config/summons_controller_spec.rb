# frozen_string_literal: true

describe Frontend::Dc20::Config::SummonsController do
  let!(:user_session) { create :user_session }
  let(:access_token) { Authkeeper::GenerateTokenService.new.call(user_session: user_session)[:result] }

  it 'returns the creature types and available traits with their modifiers', :aggregate_failures do
    get :index, params: { charkeeper_access_token: access_token }

    expect(response).to have_http_status :ok
    config = response.parsed_body.fetch('config')
    expect(config.dig('kinds', 'undead', 'en')).to eq('Undead')
    expect(config.dig('traits', 'general', 'summon_health', 'modifiers', 'max_health')).to eq('type' => 'add', 'value' => 1)
    expect(config.dig('traits', 'undead')).to have_key('summon_undead_darkvision')
  end
end
