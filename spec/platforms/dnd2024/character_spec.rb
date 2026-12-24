# frozen_string_literal: true

describe Dnd2024::Character do
  let!(:character) { create :dnd2024_character }

  it 'uses the same class hit dice for level-up hints in both editions', :aggregate_failures do
    file = Rails.root.join('app/javascript/applications/CharKeeperApp/v2/data/dnd5.json')
    dice = JSON.parse(file.read).fetch('hitDice')
    expect(dice).to eq(Dnd5::Character::HIT_DICES)
    expect(dice).to eq(described_class::HIT_DICES)
  end

  describe '.beastforms' do
    let(:forms) { described_class.beastforms }

    it 'keeps the selectable forms in sync with the server', :aggregate_failures do
      %w[v1 v2].each do |version|
        file = Rails.root.join('app/javascript/applications/CharKeeperApp', version, 'data/dnd2024.json')
        fields = version == 'v1' ? %w[name] : %w[name tier]
        expect(JSON.parse(file.read).fetch('beastforms')).to eq(forms.transform_values { |form| form.slice(*fields) })
      end
    end

    it 'provides stats and actions for every selectable form', :aggregate_failures do
      forms.each_value do |form|
        expect(form.fetch('abilities').keys).to contain_exactly('str', 'dex', 'con')
        expect(form.fetch('saves').keys).to contain_exactly('str', 'dex', 'con', 'int', 'wis', 'cha')
        expect(form.fetch('ac')).to be_positive
        expect(form.fetch('speed')).to be >= 0
        expect(form.fetch('features')).not_to be_empty
        form.fetch('features').each do |feature|
          expect(feature.fetch('name')).to include('en', 'ru')
          expect(feature.fetch('description')).to include('en', 'ru')
        end
      end
    end
  end

  describe '#decorator' do
    subject(:decorator) { described_class.find(character.id).decorator }

    before do
      torch = create :item, type: 'Dnd2024::Item'
      melee_weapon = create :item, type: 'Dnd2024::Item', kind: 'light weapon', info: { type: 'melee', caption: [] }
      thrown_weapon = create :item, type: 'Dnd2024::Item', kind: 'light weapon', info: { type: 'thrown', caption: [] }
      range_weapon = create :item, type: 'Dnd2024::Item', kind: 'light weapon', info: { type: 'range', caption: [] }
      armor = create :item, type: 'Dnd2024::Item', kind: 'light armor', info: { ac: 10 }

      create :character_item, character: character, item: torch
      create :character_item, character: character, item: melee_weapon
      create :character_item, character: character, item: thrown_weapon
      create :character_item, character: character, item: range_weapon
      create :character_item, character: character, item: armor

      feat = create :feat, :dnd2024_bardic_inspiration
      create :character_feat, feat: feat, character: character, ready_to_use: true
    end

    it 'calculates everything without errors', :aggregate_failures do
      expect(decorator.features.size).to eq 1
      expect(decorator.features.dig(0, :slug)).to eq 'bardic_inspiration'
      expect(decorator.class_save_dc).to eq %w[dex cha]
      expect(decorator.spell_classes['bard']).not_to be_nil
      expect(decorator.spells_slots).not_to be_nil
      expect(decorator.attacks).not_to be_nil
      expect(decorator.attacks_per_action).not_to be_nil
      expect(decorator.armor_class).not_to be_nil
    end

    it 'rounds up paladin and ranger levels for shared spell slots', :aggregate_failures do
      character.update!(data: character.data.merge(
        'level' => 2,
        'main_class' => 'paladin',
        'classes' => { 'paladin' => 1, 'ranger' => 1 },
        'subclasses' => { 'paladin' => nil, 'ranger' => nil }
      ))

      expect(decorator.spells_slots).to eq(1 => 3)
      expect(decorator.spell_classes.dig('paladin', :max_spell_level)).to eq(1)
      expect(decorator.spell_classes.dig('ranger', :max_spell_level)).to eq(1)
    end

    context 'for multiclass' do
      before do
        character.data = character.data.merge(
          'level' => 7,
          'main_class' => 'bard',
          'classes' => { 'bard' => 4, 'fighter' => 3 },
          'subclasses' => { 'bard' => nil, 'fighter' => 'eldritch_knight' }
        )
        character.save
      end

      it 'calculates everything without errors', :aggregate_failures do
        expect(decorator.class_save_dc).to eq %w[dex cha]
        expect(decorator.spell_classes['bard']).not_to be_nil
        expect(decorator.spell_classes['fighter']).not_to be_nil
        expect(decorator.spell_classes.dig('fighter', :save_dc)).to eq 11
        expect(decorator.spells_slots).not_to be_nil
      end
    end
  end
end
