# frozen_string_literal: true

describe SheetsContextV2::Pdf::Fate::Sheet do
  subject(:sheet) { described_class.new(character) }

  let(:character) { Character.find(create(:character, :fate).id) }

  around { |example| I18n.with_locale(:en) { example.run } }

  def pages(locale=:en)
    pdf = SheetsContextV2::Pdf::Generate.new.call(character: character, locale: locale)
    CombinePDF.parse(pdf).pages.size
  end

  it 'groups skills, preserves individual stress marks and keeps all aspect slots', :aggregate_failures do
    character.data.assign_attributes(
      selected_skills: { 'athletics' => 4, 'physique' => 3, 'will' => 3 },
      selected_stress: { 'physical' => 5 }, aspects: { 'concept' => 'Courier' },
      consequences: { 'moderate' => 'Hurt' }, fate_points: 1
    )

    expect(sheet.identity).to include(points: 1, refresh: 3)
    expect(sheet.aspects.size).to eq 5
    expect(sheet.aspects.first.last).to eq 'Courier'
    expect(sheet.skills.first(2)).to eq [['+4', 'Athletics'], ['+3', 'Physique   ·   Will']]
    expect(sheet.stress.first.last).to eq [[1, true], [2, false], [3, true], [4, false]]
    expect(sheet.consequences.second).to eq [4, 'Moderate', 'Hurt']
    expect(pages).to eq 1
  end

  it 'uses the active stunt list, linked rolls and approaches independently of stress', :aggregate_failures do
    character.data.assign_attributes(
      skills_system: 'approaches', selected_approaches: { 'quick' => 3, 'clever' => 2, 'flashy' => 2 },
      selected_stress: { 'mental' => 2 },
      stunts: [{ 'title' => 'Pilot', 'skill' => 'drive', 'approach' => nil },
               { 'title' => 'Runner', 'skill' => nil, 'approach' => 'quick', 'description' => 'Fast' }]
    )

    expect(sheet.skills).to eq [
      ['+3', 'Quick'], ['+2', 'Clever   ·   Flashy'], ['0', 'Careful   ·   Forceful   ·   Sneaky']
    ]
    expect(sheet.stress.last.last).to eq [[1, false], [2, true]]
    expect(sheet.stunts.rows(21)).to eq [{ title: 'Runner', description: 'Fast', cost: 'Quick +5' }]
    %i[en ru es].each { |locale| expect(pages(locale)).to eq 1 }
  end

  it 'keeps all six approaches together at the same modifier', :aggregate_failures do
    character.data.skills_system = 'approaches'

    expect(sheet.skills).to eq [['0', 'Careful   ·   Clever   ·   Flashy   ·   Forceful   ·   Quick   ·   Sneaky']]
    expect(pages).to eq 1
  end

  it 'supports six equal boxes with core skills and only moves long stunts to another page', :aggregate_failures do
    character.data.assign_attributes(
      stress_system: 'condensed', selected_skills: { 'will' => 4 }, selected_stress: { 'mental' => 32 },
      stunts: Array.new(4) { |i| { 'title' => "Stunt #{i}", 'skill' => 'will', 'description' => 'Focus.' } }
    )

    expect(sheet.identity[:refresh]).to eq 2
    expect(sheet.stress.last.last).to eq Array.new(5, [1, false]) + [[1, true]]
    expect(sheet.stunts.rows(21).first[:cost]).to eq 'Will +6'
    expect(pages).to eq 1
    character.data.stunts.each { |stunt| stunt['description'] = 'Longer stunt description. ' * 50 }
    expect(pages).to eq 2
  end
end
