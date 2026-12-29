# frozen_string_literal: true

describe SheetsContextV2::Pdf::Dnd::Sheet do
  subject(:sheet) { described_class.new(character) }

  let(:character) { Character.find(record.id) }

  around { |example| I18n.with_locale(:en) { example.run } }

  shared_examples 'a D&D character sheet' do
    it 'pairs each signed modifier with its own saving throw and proficiency', :aggregate_failures do
      expect(sheet.abilities.size).to eq 6
      expect(sheet.abilities).to include(
        { label: 'Dexterity', value: '+3', save: '+5', trained: true },
        { label: 'Strength', value: '+1', save: '+1', trained: false },
        { label: 'Charisma', value: '0', save: '+2', trained: true }
      )
      expect(sheet.skills.size).to eq 18
      expect(sheet.skills.map(&:first)).to eq sheet.skills.map(&:first).sort
    end

    it 'shares one pool of spell slots across multiple spellcasting classes', :aggregate_failures do
      character.data.classes = { 'bard' => 3, 'wizard' => 1 }
      character.data.subclasses = { 'bard' => nil, 'wizard' => nil }
      summaries = sheet.spells.summaries

      expect(summaries.pluck(:name)).to contain_exactly('Bard', 'Wizard')
      expect(summaries.flat_map { |summary| summary[:slots] }.pluck(:rank)).to eq [1, 2]
    end

    it 'uses the current value and maximum for custom resources' do
      resource = create(:custom_resource, name: 'Luck', max_value: 4)
      create(:character_resource, character: character, custom_resource: resource, value: 2)

      expect(sheet.resources).to include(['Luck', 2, 4])
    end

    it 'prints available hit dice and death saves', :aggregate_failures do
      character.data.hit_dice = { '6' => 1, '8' => 3, '10' => 0 }
      character.data.spent_hit_dice = { '8' => 1 }
      character.data.death_saving_throws = { 'success' => 1, 'failure' => 2 }

      expect(sheet.hit_dice).to eq [['d6', 1, 1], ['d8', 2, 3]]
      expect(sheet.death_saves).to eq [['Successes', 1], ['Failures', 2]]
    end

    it 'omits unused pages even for a caster with known spells' do
      add_spell(1, ready: false)

      result = SheetsContextV2::Pdf::Generate.new.call(character: character)
      expect(CombinePDF.parse(result).pages.size).to eq 1
    end

    it 'prints all four pages with feat limits, item notes, carried weight and prepared spells', :aggregate_failures do
      create(:character_feat, character: character, feat: inspiration, used_count: 1, notes: 'Sing')
      create(:character_item, character: character, notes: 'Bright', states: { backpack: 3, storage: 2 })
      add_spell(1)

      expect(sheet.feats.rows(21)).to contain_exactly(include(notes: 'Sing', details: '2 / 3 · Short rest'))
      expect(sheet.equipment.rows.first).to include(notes: 'Bright', quantity: 3)
      expect(sheet.equipment.summary.last[:value]).to eq '3.0 / 195'
      %i[en ru es].each do |locale|
        result = SheetsContextV2::Pdf::Generate.new.call(character: character, locale: locale)
        expect(CombinePDF.parse(result).pages.size).to eq 4
      end
    end

    it 'sorts cantrips first, filters the spellbook and tracks spent slots once', :aggregate_failures do
      add_spell(2)
      add_spell(0)
      add_spell(1, ready: false)
      character.data.spent_spell_slots = { '1' => 2 }
      spells = sheet.spells

      expect(spells.rows.pluck(:rank, :marks)).to eq [[0, 0], [2, 4]]
      expect(spells.rows.last[:details]).to include('Remember')
      expect(spells.summaries.first[:slots]).to eq [
        { rank: 1, maximum: 4, spent: 2 }, { rank: 2, maximum: 3, spent: 0 }
      ]
    end
  end

  context 'with the 2014 rules' do
    let(:record) { create(:character, :bard) }
    let(:inspiration) { create(:feat, :dnd5_bardic_inspiration) }

    def add_spell(level, ready: true)
      spell = create(:spell, data: { level: level, school: 'evocation' })
      create(:character_spell, character: character, spell: spell, notes: 'Remember',
                               data: { ready_to_use: ready, prepared_by: 'bard' })
    end

    it_behaves_like 'a D&D character sheet'

    it 'prints a single page for a monk with no spells, equipment or feats' do
      monk = Character.find(create(:character).id)
      result = SheetsContextV2::Pdf::Generate.new.call(character: monk)

      expect(CombinePDF.parse(result).pages.size).to eq 1
    end

    it 'shows the school and caster statistics available for older spells' do
      add_spell(1)
      expect(sheet.spells.rows.first).to include(school: 'Evocation', source: 'Bard', attack: '+2', dc: 10)
    end

    it 'includes an innate spell just once even when also prepared' do
      character.data.race = 'tiefling'
      spell = create(:spell, slug: 'hellish_rebuke')
      create(:character_spell, character: character, spell: spell, data: { ready_to_use: true }, notes: 'Reaction')

      expect(sheet.spells.rows).to contain_exactly(include(details: '1 per day · Level 2 · Reaction'))
    end
  end

  context 'with the 2024 rules' do
    let(:record) { create(:dnd2024_character) }
    let(:inspiration) { create(:feat, :dnd2024_bardic_inspiration) }

    def add_spell(level, ready: true)
      info = { level: level, time: 'A', range: '60,ft', dc: 'wis', components: 'v,s', effects: ['damage,1d6'] }
      spell = create(:feat, :dnd2024, origin: 6, title: { en: 'Spell' }, info: info)
      create(:character_feat, character: character, feat: spell, ready_to_use: ready, notes: 'Remember',
                              value: { prepared_by: 'bard' })
    end

    it_behaves_like 'a D&D character sheet'

    it 'prints only assigned movement modes for a character outside a beast form' do
      create(:character_bonus, bonusable: character, enabled: true, value: { 'speeds.climb' => { type: 'set', value: 20 } })

      expect(sheet.details).to include(['Movement', 'Climb 20'])
    end

    it 'includes an always available cantrip even without a prepared entry' do
      character.data.species = 'aasimar'
      create(:feat, :dnd2024, origin: 6, slug: 'light', title: { en: 'Light' }, info: { level: 0 })

      expect(sheet.spells.rows).to contain_exactly(include(name: 'Light', marks: 0, details: 'Innate'))
    end

    it 'distinguishes expertise from ordinary training' do
      character.data.selected_skills = { 'acrobatics' => 2 }
      expect(sheet.skills).to include(['Acrobatics', 'Dex', 2, '+7'])
    end

    it 'uses the spell ability override and keeps spells off the feats page', :aggregate_failures do
      add_spell(1).update!(value: { 'spell_ability' => 'wis' })

      expect(sheet.feats).to be_empty
      expect(sheet.spells.rows.first).to include(defense: 'Wis 13', range: '60 ft', details: include('1d6'))
    end
  end
end
