# frozen_string_literal: true

describe Character do
  it 'factory should be valid' do
    character = build :character

    expect(character).to be_valid
  end

  it 'has stable list order for characters created at the same time' do
    ids = %w[00000000-0000-4000-8000-000000000002 00000000-0000-4000-8000-000000000001]
    time = 1.hour.ago
    ids.each { |id| create :character, id: id, created_at: time }

    expect(described_class.in_list_order.pluck(:id)).to eq ids.reverse
  end
end
