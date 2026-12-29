# frozen_string_literal: true

describe SheetsContextV2::Pdf::Cosmere::Sheet do
  subject(:sheet) { described_class.new(character) }

  let(:character) { Cosmere::Character.find(create(:character, :cosmere).id) }

  around { |example| I18n.with_locale(:en) { example.run } }

  def pages(locale=:en)
    pdf = SheetsContextV2::Pdf::Generate.new.call(character: character, locale: locale)
    CombinePDF.parse(pdf).pages.size
  end

  it 'pairs each defense with the modified attributes and includes custom and surge skills', :aggregate_failures do
    character.data.assign_attributes(
      abilities: { 'str' => 3, 'spd' => 2, 'int' => 3, 'wil' => 2, 'awa' => 2, 'pre' => 1 },
      selected_skills: { 'sail' => 2, 'adhesion' => 1 }, additional_skills: { 'sail' => { 'ability' => 'str', 'name' => 'Sail' } }
    )
    create(:character_bonus, bonusable: character, value: { str: { type: 'add', value: 1 } })

    expect(sheet.abilities.first[:value]).to eq 4
    expect(sheet.defenses.map(&:last)).to eq [16, 15, 13]
    expect(sheet.skills).to include(['Sail', 'Str', 2, '+6'], ['Adhesion', 'Pre', 1, '+2'])
    expect(sheet.attacks.first).to include(damage: '1d4+4', bonus: '+4')
    expect(pages).to eq 1
  end

  it 'shows the purpose, obstacle, goals with progress and connections on a compact overview', :aggregate_failures do
    character.data.assign_attributes(
      purpose: 'Find the map', obstacle: 'Fear of heights', goals: [{ 'text' => 'Reach the pass', 'counter' => 2 }],
      connections: [{ 'text' => 'Caravan guard' }], money: 9
    )

    expect(sheet.story.flatten).to include('Find the map', 'Fear of heights', 'Caravan guard', include('2 / 3'))
    expect(sheet.details).to include(['Money', 9])
    %i[ru es en].each { |locale| expect(pages(locale)).to eq 1 }
  end

  it 'keeps verbose goals on a separate page and retains core skills on overflow', :aggregate_failures do
    character.data.goals = Array.new(10) { |i| { 'text' => "Goal #{i} " * 12, 'counter' => 1 } }
    character.data.additional_skills = (1..45).to_h { |i| ["s#{i}", { 'name' => "Specialty #{i}", 'ability' => 'str' }] }

    expect(sheet.skills(limit: 30).map(&:first)).to include('Survival')
    expect(pages).to eq 2
  end

  it 'resolves equipment expertise using only items available to the owner', :aggregate_failures do
    character.data.expertises = character.data.expertises.merge('weapon' => %w[rod private])
    create(:item, type: 'Cosmere::Item', kind: 'weapon', slug: 'rod', name: { en: 'Silver rod' })
    create(:item, type: 'Cosmere::Item', kind: 'weapon', slug: 'private', user: create(:user), name: { en: 'Hidden' })

    expect(sheet.details).to include(['Expertises', 'Silver rod, private'])
    expect(sheet.details.join).not_to include('Hidden')
  end

  it 'prints powers as evaluated talents and never creates a spell sheet', :aggregate_failures do
    feat = Cosmere::Feat.create!(
      origin: :surge, kind: :static, title: { en: 'Light' }, description: { en: '**Heal** {{value}} HP.' },
      info: { formulas: { value: 'level + 2' }, investiture: true }, price: { a: 1 }
    )
    create(:character_feat, character: character, feat: feat, notes: 'Before dusk')
    item = create(:item, type: 'Cosmere::Item', data: { weight: 1.5 })
    states = Character::Item.default_states.merge('backpack' => 2, 'storage' => 4)
    create(:character_item, character: character, item: item, states: states, notes: 'Dry')

    expect(sheet.resources).to include(['Investiture', 0, 2])
    expect(sheet.equipment.summary.last[:value]).to eq '3.0 / 50'
    expect(sheet.feats.rows(21)).to contain_exactly(include(description: 'Heal 3 HP.', cost: '1 A', notes: 'Before dusk'))
    expect(pages).to eq 3
  end
end
