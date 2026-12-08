# frozen_string_literal: true

describe LootTablesContext::Daggerheart::ItemMapper do
  subject(:attributes) { described_class.new.call(record) }

  let(:record) do
    {
      'id' => 'w25',
      'kind' => 'weapon',
      'name' => { 'en' => 'Arcane Gauntlets' },
      'text' => { 'en' => 'A magical weapon.' },
      'tier' => 4,
      'stats' => {
        'trait' => 'presence',
        'range' => 'far',
        'burden' => 1,
        'damage' => { 'dice' => 'd8', 'bonus' => 4, 'type' => 'mag' }
      }
    }
  end

  it 'maps an external weapon to a system-owned Daggerheart item', :aggregate_failures do
    expect(attributes).to include(
      type: 'Daggerheart::Item',
      kind: 'primary weapon',
      user_id: nil,
      external_source: 'daggerheart_loot',
      external_id: 'w25'
    )
    expect(attributes[:info]).to include(
      'tier' => 4,
      'trait' => 'pre',
      'damage' => 'd8',
      'damage_bonus' => 4,
      'damage_type' => 'magic'
    )
  end

  context 'with armor' do
    let(:record) do
      {
        'id' => 'a1',
        'kind' => 'armor',
        'name' => { 'en' => 'Armor' },
        'text' => { 'en' => 'Protective armor.' },
        'tier' => 2,
        'stats' => { 'armor_score' => 4, 'thresholds' => { 'major' => 8, 'severe' => 16 } }
      }
    end

    it 'maps armor modifiers' do
      expect(attributes[:modifiers]).to eq(
        'armor_score' => { 'type' => 'add', 'value' => 4 },
        'damage_thresholds.major' => { 'type' => 'add', 'value' => 8 },
        'damage_thresholds.severe' => { 'type' => 'add', 'value' => 16 }
      )
    end
  end
end
