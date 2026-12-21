# frozen_string_literal: true

describe Frontend::Pathfinder2::Config::ConditionsController do
  let!(:user_session) { create :user_session }
  let(:access_token) { Authkeeper::GenerateTokenService.new.call(user_session: user_session)[:result] }

  it 'provides values only for graded conditions', :aggregate_failures do
    get :index, params: { charkeeper_access_token: access_token }

    expect(response).to have_http_status :ok
    conditions = response.parsed_body.fetch('conditions')
    expect(conditions.fetch('unconscious')['value']).to be_falsey
    expect(conditions.fetch('frightened')['value']).to be(true)
  end
end
