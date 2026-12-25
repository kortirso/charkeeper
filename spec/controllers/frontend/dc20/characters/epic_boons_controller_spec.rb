# frozen_string_literal: true

describe Frontend::Dc20::Characters::EpicBoonsController do
  let(:user_session) { create :user_session }
  let(:access_token) { Authkeeper::GenerateTokenService.new.call(user_session: user_session)[:result] }
  let(:pc) { Dc20::Character.find(create(:dc20_character, user: user_session.user).id) }
  let(:credentials) { { character_id: pc.id, charkeeper_access_token: access_token } }

  it 'returns eligibility and persists only valid, system-owned boons', :aggregate_failures do
    pc.update!(data: { level: 20, main_class: 'bard', epic_boon_points: 2 })
    row = Dc20Catalog.rows('feats').find { |entry| entry['slug'] == 'archmage' }
    boon = Dc20::Feat.create!(row)
    custom = Dc20::Feat.create!(row.merge('user' => pc.user))
    get :index, params: credentials
    expect(response.parsed_body.fetch('epic_boons').pluck('id')).to eq [boon.id]
    post :create, params: credentials.merge(boon_id: custom.id)
    expect(response).to have_http_status :unprocessable_content
    post :create, params: credentials.merge(boon_id: boon.id)
    expect(response).to have_http_status :created
    expect(response.parsed_body.fetch('character')).to include('epic_boon_points' => 1, 'mana_spend_limit' => 11)
    get :index, params: credentials
    expect(response.parsed_body.fetch('epic_boons').sole).to include('available' => false)
    post :create, params: credentials.merge(boon_id: boon.id)
    expect(response).to have_http_status :unprocessable_content
  end
end
