# frozen_string_literal: true

describe SheetsContextV2::Pdf::Cthulhu7::Sheet do
  subject(:sheet) { described_class.new(character) }

  let(:character) { Character.find(create(:character, :cthulhu7).id) }

  around { |example| I18n.with_locale(:en) { example.run } }

  def pages(locale=:en)
    pdf = SheetsContextV2::Pdf::Generate.new.call(character: character, locale: locale)
    CombinePDF.parse(pdf).pages.size
  end

  it 'prints thresholds, visible specializations and improvement marks in name order', :aggregate_failures do
    character.data.abilities['str'] = 65
    character.data.assign_attributes(
      selected_skills: { 'history' => 57 }, hidden_skills: ['accounting'],
      additional_skills: { 'art' => { 'name' => 'Art', 'start' => 20 } }, improved_skills: ['history']
    )

    expect(sheet.abilities.first).to eq ['Strength', 65, 32, 13]
    expect(sheet.skills).to include(['History', 57, 28, 11, true], ['Art', 20, 10, 4, false])
    expect(sheet.skills.map(&:first)).not_to include('Accounting')
    expect(sheet.skills.map(&:first)).to eq sheet.skills.map(&:first).sort_by(&:downcase)
    expect(pages).to eq 1
  end

  it 'keeps damage dice and calculates chances from the appropriate skill', :aggregate_failures do
    character.data.abilities.merge!('str' => 65, 'siz' => 60)
    character.data.selected_skills = { 'fighting' => 50, 'firearms_handguns' => 65 }
    info = { skill: 'firearms_handguns', attacks: 3, damage: '1d10', distance: '15' }
    item = create(:item, type: 'Cthulhu7::Item', kind: 'weapon', info: info, data: {})
    create(:character_item, character: character, item: item, states: Character::Item.default_states.merge('hands' => 1))

    expect(sheet.attacks.first).to include(bonus: '50%', damage: '1d3+1d4')
    expect(sheet.attacks.last).to include(bonus: '65%', damage: '1d10', range: '15', attacks: 3)
    expect(sheet.equipment.rows.first).not_to have_key(:weight)
  end

  it 'fits extra skills on the overview and combines short biographies with equipment', :aggregate_failures do
    character.data.additional_skills = 50.times.to_h { |i| [i.to_s, { 'name' => "Custom #{i}", 'start' => 5 }] }
    character.data.description = '  Name and occupation  '
    character.data.people = '  '
    expect(sheet.biography).to eq [{ title: 'Personal description', description: 'Name and occupation' }]
    expect(pages).to eq 2

    item = create(:item, type: 'Cthulhu7::Item', kind: 'item', data: {})
    states = Character::Item.default_states.merge('backpack' => 1)
    create(:character_item, character: character, item: item, states: states, notes: 'Spare')
    %i[en ru es].each { |locale| expect(pages(locale)).to eq 2 }

    character.data.description = 'A very long biography. ' * 600
    expect(pages).to eq 3
  end
end
