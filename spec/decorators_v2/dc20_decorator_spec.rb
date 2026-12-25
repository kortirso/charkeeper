# frozen_string_literal: true

describe Dc20Decorator do
  subject(:decorator) { described_class.new.call(character: character_record) }

  let!(:character) { create :dc20_character }
  let!(:character_record) { Character.find(character.id) }

  before do
    create :character_bonus,
           bonusable: character,
           enabled: true,
           value: {
             'mig' => { 'type' => 'add', 'value' => 1 },
             'int' => { 'type' => 'add', 'value' => 2 },
             'starting_movement' => { 'type' => 'add', 'value' => 2 },
             'visions.dark' => { 'type' => 'set', 'value' => 10 },
             'damages' => { 'type' => 'concat', 'value' => ['cold', 'resist', 1] },
             'combat_expertise' => { 'type' => 'flat_concat', 'value' => %w[heavy_armor heavy_shield] }
           }

    torch = create :item,
                   modifiers: {
                     'speeds.swim' => { 'type' => 'set', 'value' => 0 },
                     'starting_movement' => { 'type' => 'set', 'value' => 'int + combat_mastery' },
                     'damages' => {
                       'type' => 'concat', 'value' => [%w[elemental resist half], %w[physical resist half]]
                     }
                   }

    create :character_item, character: character, item: torch, states: Character::Item.default_states.merge('hands' => 1)
  end

  it 'decorates character', :aggregate_failures do
    result = decorator

    expect(result.abilities['mig']).to eq 1
    expect(result.abilities['int']).to eq 1
    expect(result.modified_abilities['mig']).to eq 2
    expect(result.modified_abilities['int']).to eq 3
    expect(result.starting_movement).to eq 7
    expect(result.speeds['swim']).to eq 5
    expect(result.visions['dark']).to eq 10
    expect(result.damages['bludge']).to eq({ abs: 0, multi: 1 })
    expect(result.damages['cold']).to eq({ abs: 1, multi: 1 })
    expect(result.damages['poison']).to eq({ abs: 0, multi: 1 })
    expect(result.combat_expertise).to eq %w[heavy_armor shield]
  end

  it 'applies bonuses to attributes outside the recommended range' do
    character_record.data.abilities = { 'mig' => 5, 'agi' => 1, 'int' => -2, 'cha' => 0 }
    expect(decorator.modified_abilities).to include('mig' => 6, 'int' => 0, 'prime' => 6)
  end

  it 'derives available Save Points from permanent Charisma even for the simple sheet' do
    character_record.data.save_bonuses = { 'mig' => 1 }
    expect(character_record.decorator(simple: true).save_points).to eq 2
  end

  it 'uses the class tables for each class before paths', :aggregate_failures do
    expected = {
      %w[barbarian champion commander hunter monk rogue] => [23, 7, 7, 0, 0],
      %w[bard cleric druid sorcerer warlock wizard] => [16, 0, 0, 21, 9],
      %w[spellblade] => [19, 3, 3, 12, 4]
    }
    expect(expected.keys.flatten).to match_array(Dc20::Character.classes_info.keys)
    expected.each do |classes, totals|
      classes.each do |main_class|
        character_record.data.main_class = main_class
        character_record.data.level = 10
        result = character_record.decorator
        expect(
          [
            result.health['max'] - 2, result.stamina_points['max'], result.maneuver_points,
            result.mana_points['max'], result.spells
          ]
        ).to eq(totals), main_class
      end
    end
  end

  it 'counts each path benefit once and adds Might again at 11', :aggregate_failures do
    character_record.data.level = 11
    character_record.data.paths = { 'martial' => 2, 'spellcaster' => 1 }
    result = decorator
    expect(result.health['max']).to eq 31
    expect(result.stamina_points['max']).to eq 9
    expect(result.spells).to eq 2
    expect(result.mana_points['max']).to eq 3
    expect(result.tier).to eq 3
    expect(result.combat_expertise).to include('weapon', 'shield', 'heavy_armor', 'light_armor')
  end

  it 'uses the original HP thresholds before Doomed and applies exhaustion to checks and saves', :aggregate_failures do
    character_record.data.level = 1
    character_record.data.main_class = 'bard'
    character_record.data.conditions_v2 = { 'doomed' => 2, 'exhaustion' => 1 }
    expect(decorator.health).to include('max' => 7, 'bloodied' => 5, 'well_bloodied' => 3)
    expect(decorator.attribute_saves.fetch('agi')).to eq 1
    expect(decorator.speeds.fetch('ground')).to eq 4
    expect(decorator.attack).to eq 3
    expect(decorator.save_dc).to eq 13
  end

  it 'does not stack multipliers and cancels opposite effects', :aggregate_failures do
    character_record.data.resistances = [
      %w[fire resist], %w[fire vulner], %w[fire vulner double], %w[poison resist half],
      %w[psychic limited], %w[bludge immune], %w[true resist]
    ]
    expect(decorator.damages['fire']).to eq(abs: 0, multi: 0)
    expect(decorator.damages['poison']).to eq(abs: 0, multi: 1)
    expect(decorator.damages['psychic']).to eq(abs: 0, multi: 0, limited: true)
    expect(decorator.damages['bludge']).to eq(immune: true)
    expect(decorator.damages).not_to have_key('true')
  end

  it 'keeps legacy fixed changes separate from grouped and limited resistance', :aggregate_failures do
    character_record.data.resistances = [
      %w[fire resist 2], %w[fire vulner 1], %w[elemental resist half], %w[fire resist],
      %w[psychic limited], %w[psychic vulner double], %w[psychic limited]
    ]
    expect(decorator.damages['fire']).to eq(abs: 1, multi: 1)
    expect(decorator.damages['psychic']).to eq(abs: 0, multi: -1, limited: true)
  end

  it 'uses each Tier for a brutal critical hit', :aggregate_failures do
    [1, 5, 10, 15, 20].each.with_index(1) do |level, tier|
      character_record.data.level = level
      hit = character_record.decorator.attacks.first
      expect(hit[:brutal_damage] + hit[:critical_bonus] - hit[:damage]).to eq(3 * tier)
    end
  end

  it 'never turns an exhausted speed negative and retains independent speeds', :aggregate_failures do
    character_record.data.level = 1
    character_record.data.speeds = { 'ground' => 5, 'climb' => 3, 'flight' => 8 }
    character_record.data.conditions_v2 = { 'exhaustion' => 5 }
    expect(decorator.speeds).to include('ground' => 0, 'swim' => 0, 'climb' => 0, 'flight' => 3)
    expect(decorator.martial_check).to eq(-1)
    expect(decorator.spell_check).to eq(-1)
  end

  it 'adds Tier to heavy, brutal and critical hits', :aggregate_failures do
    character_record.data.level = 5
    attack = decorator.attacks.first
    expect(attack).to include(heavy_damage: 2, brutal_damage: 4, critical_bonus: 2)
  end

  context 'with active wild form' do
    let!(:dc20_wild_form) { create :dc20_wild_form, parent: character }

    before do
      character_record.data.wild_form = dc20_wild_form.id
      character_record.save
    end

    it 'decorates character', :aggregate_failures do
      result = decorator

      expect(result.abilities['mig']).to eq 1
      expect(result.abilities['int']).to eq 1
      expect(result.modified_abilities['mig']).to eq 2
      expect(result.modified_abilities['int']).to eq 3
      expect(result.starting_movement).to eq 5
      expect(result.speeds).not_to have_key('swim')
      expect(result.visions['dark']).to eq 10
      expect(result.damages).to eq('cold' => { abs: 1, multi: 0 })
      expect(result.attacks.first).to include(damage: 1, heavy_damage: 3, brutal_damage: 4, critical_bonus: 2)
      expect(result.combat_expertise).to eq %w[heavy_armor shield]
    end
  end
end
