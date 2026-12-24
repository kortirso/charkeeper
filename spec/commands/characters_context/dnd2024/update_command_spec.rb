# frozen_string_literal: true

describe CharactersContext::Dnd2024::UpdateCommand do
  subject(:command_call) { instance.call(params) }

  let(:instance) { described_class.new }
  let!(:character) { create :dnd2024_character }
  let(:valid_params) do
    {
      character: Dnd2024::Character.find(character.id), classes: { 'bard' => 5 }
    }
  end

  before do
    create :feat, :dnd2024_bardic_inspiration, conditions: { 'level' => 5 }, slug: 'advances_inspiration', origin: 1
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
    let(:params) do
      valid_params.merge(classes: { 'bard' => 4, 'wizard' => 1 }, health: { current: 1, max: 13, temp: 3 })
    end

    it 'persists the level, subclass keys and health together', :aggregate_failures do
      command_call
      data = character.reload.data

      expect(data.level).to eq(5)
      expect(data.subclasses).to eq('bard' => nil, 'wizard' => nil)
      expect(data.health).to eq('current' => 1, 'max' => 13, 'temp' => 3)
    end
  end

  context 'for valid params' do
    let(:params) { valid_params }

    it 'updates character and successfully serialize', :aggregate_failures do
      expect { command_call }.to change(Character::Feat, :count).by(1)

      json = Panko::Response.create do |response|
        { 'character' => response.serializer(command_call[:result], Dnd2024::CharacterSerializer) }
      end
      expect { JSON.parse(json.to_json) }.not_to raise_error

      expect {
        instance.call({ character: Dnd2024::Character.find(character.id), classes: { 'bard' => 4 } })
      }.to change(Character::Feat, :count).by(-1)
    end
  end
end
