# frozen_string_literal: true

describe CharactersContext::Dnd5::UpdateCommand do
  subject(:command_call) { instance.call(params) }

  let(:instance) { described_class.new }
  let!(:character) { create :character }
  let(:valid_params) do
    {
      character: Dnd5::Character.find(character.id), classes: { 'monk' => 4, 'druid' => 1 }
    }
  end

  before do
    create :spell, available_for: ['druid']
    create :spell, available_for: ['wizard']
  end

  context 'with weapon proficiencies' do
    let(:params) { { character: valid_params[:character], weapon_skills: [item.slug] } }
    let(:item) { create :item, slug: 'dagger', kind: 'weapon', info: { weapon_skill: 'light' } }

    it 'persists individual weapons' do
      command_call
      expect(character.reload.data.weapon_skills).to eq(['dagger'])
    end
  end

  context 'when leveling with a new class and health' do
    let(:params) { valid_params.merge(health: { current: 17, max: 42, temp: 3 }) }

    before { character.update!(data: character.data.merge('subclasses' => { 'monk' => 'way_of_the_open_hand' })) }

    it 'persists health and level while keeping existing subclasses', :aggregate_failures do
      command_call
      data = valid_params[:character].reload.data

      expect(data.level).to eq(5)
      expect(data.subclasses).to eq('monk' => 'way_of_the_open_hand', 'druid' => nil)
      expect(data.health).to eq('current' => 17, 'max' => 42, 'temp' => 3)
    end
  end

  context 'when adding a wizard level' do
    let(:params) { valid_params.merge(classes: { 'monk' => 4, 'wizard' => 1 }) }

    it 'does not learn the entire wizard list', :aggregate_failures do
      expect { command_call }.not_to change(Character::Spell, :count)
      expect(character.reload.data.classes).to include('wizard' => 1)
    end
  end

  context 'for valid params' do
    let(:params) { valid_params }

    it 'updates character and successfuly serialize', :aggregate_failures do
      expect { command_call }.to change(Character::Spell, :count).by(1)

      json = Panko::Response.create do |response|
        { 'character' => response.serializer(command_call[:result], Dnd5::CharacterSerializer) }
      end
      expect { JSON.parse(json.to_json) }.not_to raise_error

      expect {
        instance.call({ character: Dnd5::Character.find(character.id), classes: { 'monk' => 4 } })
      }.to change(Character::Spell, :count).by(-1)
    end
  end
end
