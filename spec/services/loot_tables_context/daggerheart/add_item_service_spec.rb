# frozen_string_literal: true

describe LootTablesContext::Daggerheart::AddItemService do
  subject(:service_call) { described_class.new(client: client).call(character: character, token: token) }

  let(:client) { instance_double(DaggerheartLootApi::Client, record: { status: 200, body: record }) }
  let(:character) { build_stubbed(:character, :daggerheart) }
  let(:loot_table) do
    LootTable.create!(
      provider: 'daggerheart', source: 'daggerheart_loot', external_id: 'vault',
      title: { en: 'Vault' }, mode: 'table'
    )
  end
  let(:token) do
    Rails.application.message_verifier(:loot_result).generate(
      { loot_table_id: loot_table.id, result_id: 'external-1' }, expires_in: 15.minutes
    )
  end
  let(:record) do
    {
      'id' => 'external-1', 'kind' => 'item', 'name' => { 'en' => 'Loot' },
      'text' => { 'en' => 'Loot description' }, 'stats' => nil
    }
  end
  let(:add_command) { instance_double(CharactersContext::Items::AddCommand, call: { result: true }) }

  before do
    allow(Charkeeper::Container).to receive(:resolve)
      .with('commands.characters_context.items.add').and_return(add_command)
  end

  it 'persists an external item once and links it to the loot table', :aggregate_failures do
    expect { 2.times { service_call } }
      .to change { Daggerheart::Item.where(external_source: 'daggerheart_loot').count }.by(1)
      .and change(LootTableItem, :count).by(1)
    expect(Daggerheart::Item.last.user_id).to be_nil
  end
end
