# frozen_string_literal: true

describe CharactersContext::Dc20::Potions::ConsumeCommand do
  let(:pc) { Dc20::Character.find(create(:dc20_character).id) }
  let(:potion) { Dc20::Item.create!(Dc20Catalog.rows('items').find { |row| row['slug'] == 'healing_potion_2' }) }

  it 'keeps the existing healing limits and consumes exactly one potion from the selected stack', :aggregate_failures do
    link = pc.items.create!(item: potion, states: Character::Item.default_states.merge('backpack' => 2))
    pc.data.conditions_v2 = { 'doomed' => 1 }
    pc.save!
    command = described_class.new
    params = { character: pc, character_item: link }
    expect(command.call(**params, from_state: 'hands')).to have_key(:errors)
    expect(command.call(**params, from_state: 'backpack')).to have_key(:result)
    expect(pc.reload.data.health['current']).to eq 4
    expect(link.reload.states['backpack']).to eq 1
    expect(command.call(**params, from_state: 'backpack')).to have_key(:result)
    expect(pc.items).to be_empty
  end
end
