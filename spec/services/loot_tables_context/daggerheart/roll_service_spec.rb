# frozen_string_literal: true

describe LootTablesContext::Daggerheart::RollService do
  subject(:service) { described_class.new(client: client) }

  let(:client) { instance_spy(DaggerheartLootApi::Client) }
  let(:external_result) do
    {
      status: 200,
      body: {
        'dice' => { 'kind' => 'd100', 'count' => 1 },
        'results' => [{ 'n' => 42, 'record' => {
          'id' => 'external-1', 'kind' => 'item', 'name' => { 'en' => 'Loot' },
          'text' => { 'en' => '**Loot**' }, 'plain' => { 'en' => 'Loot' }
        } }]
      }
    }
  end

  it 'rolls the local std table with a dice count' do
    item = create(:item, :daggerheart, kind: 'item')
    table = create_table(
      external_id: 'items', mode: 'std', source: 'charkeeper',
      configuration: { kind: 'item', options: { dice: { min: 1, max: 6 } } }
    )
    allow(Daggerheart::Item).to receive(:loot).with(type: 'item', dices: 2).and_return(item)

    expect(service.call(loot_table: table, options: { 'dice' => 2 }).dig(:result, :items, 0, :id)).to eq(item.id)
  end

  it 'rolls an alt table with rarity and kind' do
    table = create_table(
      external_id: 'alt', mode: 'alt',
      configuration: { options: { rarity: %w[common rare], kinds: %w[item consumable] } }
    )
    allow(client).to receive(:roll).and_return(external_result)

    service.call(loot_table: table, options: { 'rarity' => 'rare', 'kind' => 'item' })

    expect(client).to have_received(:roll).with(section: 'alt', payload: { rarity: 'rare', kinds: ['item'] })
  end

  it 'rolls a table mode without additional options' do
    table = create_table(external_id: 'artifacts', mode: 'table')
    allow(client).to receive(:roll).and_return(external_result)

    service.call(loot_table: table)

    expect(client).to have_received(:roll).with(section: 'artifacts', payload: {})
  end

  it 'rolls a part table with a configured part' do
    table = create_table(
      external_id: 'vault', mode: 'part',
      configuration: { parts: [{ id: 'weapons', name: { en: 'Weapons' } }] }
    )
    allow(client).to receive(:roll).and_return(external_result)

    service.call(loot_table: table, options: { 'part' => 'weapons' })

    expect(client).to have_received(:roll).with(section: 'vault', payload: { part: 'weapons' })
  end

  def create_table(external_id:, mode:, source: 'daggerheart_loot', configuration: {})
    table = LootTable.find_or_initialize_by(provider: 'daggerheart', source: source, external_id: external_id)
    table.update!(title: { en: external_id.titleize }, mode: mode, configuration: configuration, active: true)
    table
  end
end
