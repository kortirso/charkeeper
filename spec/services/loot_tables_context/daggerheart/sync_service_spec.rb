# frozen_string_literal: true

describe LootTablesContext::Daggerheart::SyncService do
  subject(:service_call) { described_class.new(client: client).call }

  let(:client) { instance_double(DaggerheartLootApi::Client) }
  let(:payload) do
    {
      'data_version' => '2026-12-08',
      'sections' => [
        { 'id' => 'std', 'name' => { 'en' => 'Core' }, 'mode' => 'std', 'options' => {} },
        {
          'id' => 'vault',
          'name' => { 'en' => 'Vault of Ages' },
          'mode' => 'part',
          'parts' => [{ 'id' => 'weapons', 'name' => { 'en' => 'Weapons' } }]
        }
      ]
    }
  end

  before do
    Rails.cache.delete(described_class::CACHE_KEY)
    allow(client).to receive(:rolls).with(etag: nil).and_return(status: 200, body: payload, etag: 'etag-1')
  end

  it 'syncs external sections and skips the external core table', :aggregate_failures do
    expect { service_call }.to change(LootTable.daggerheart.external, :count).by(1)

    table = LootTable.find_by!(source: 'daggerheart_loot', external_id: 'vault')
    expect(table).to have_attributes(mode: 'part', data_version: '2026-12-08', active: true)
    expect(table.configuration['parts']).to eq(payload['sections'].last['parts'])
    expect(LootTable.exists?(source: 'daggerheart_loot', external_id: 'std')).to be(false)
  end

  it 'deactivates sections removed by the provider' do
    stale = LootTable.create!(
      provider: 'daggerheart', source: 'daggerheart_loot', external_id: 'old',
      title: { en: 'Old' }, mode: 'table'
    )

    service_call

    expect(stale.reload).not_to be_active
  end
end
