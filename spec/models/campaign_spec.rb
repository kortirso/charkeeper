# frozen_string_literal: true

describe Campaign do
  it 'factory should be valid' do
    campaign = build :campaign, :dnd5

    expect(campaign).to be_valid
  end

  it 'has stable list order for campaigns created at the same time' do
    ids = %w[00000000-0000-4000-8000-000000000002 00000000-0000-4000-8000-000000000001]
    time = 1.hour.ago
    ids.each { |id| create :campaign, id: id, created_at: time }

    expect(described_class.in_list_order.pluck(:id)).to eq ids.reverse
  end

  describe 'order of characters' do
    let!(:campaign) { create :campaign, :daggerheart }
    # the character that joined last has the lowest id and is saved first, so only sorting gives the expected order
    let!(:last) { create :character, :daggerheart, id: '00000000-0000-4000-8000-000000000001' }
    let!(:first) { create :character, :daggerheart, id: '00000000-0000-4000-8000-000000000002' }

    before do
      create :campaign_character, campaign: campaign, character: last
      create :campaign_character, campaign: campaign, character: first, created_at: 1.day.ago
    end

    it 'returns characters in order of joining', :aggregate_failures do
      expect(campaign.characters.to_a.map(&:id)).to eq [first.id, last.id]
      expect(campaign.campaign_characters.map(&:character_id)).to eq [first.id, last.id]
      expect(described_class.includes(:characters).find(campaign.id).characters.map(&:id)).to eq [first.id, last.id]
    end

    it 'sorts by id when characters joined at the same time' do
      time = 1.hour.ago
      campaign.campaign_characters.destroy_all
      [last, first].each.with_index do |character, index|
        create :campaign_character,
               id: "00000000-0000-4000-8000-00000000001#{2 - index}", campaign: campaign, character: character, created_at: time
      end

      expect(campaign.reload.characters.to_a.map(&:id)).to eq [first.id, last.id]
    end
  end
end
