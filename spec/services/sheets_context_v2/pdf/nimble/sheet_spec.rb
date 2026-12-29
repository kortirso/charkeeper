# frozen_string_literal: true

describe SheetsContextV2::Pdf::Nimble::Sheet do
  subject(:sheet) { described_class.new(character) }

  let(:character) { Nimble::Character.find(create(:nimble_character).id) }

  around { |example| I18n.with_locale(:en) { example.run } }

  def pages(locale=:en)
    pdf = SheetsContextV2::Pdf::Generate.new.call(character: character, locale: locale)
    CombinePDF.parse(pdf).pages.size
  end

  def spell(name, **)
    Nimble::Feat.create!(
      title: { en: name }, slug: name.downcase, origin: :spell, origin_value: 'fire',
      kind: :static, info: { level: 1 }, **
    )
  end

  it 'shows save advantage and disadvantage, only final skill modifiers and spent wounds', :aggregate_failures do
    character.data.assign_attributes(skill_levels: { 'might' => 10 }, wounds_spent: 2, hit_die_spent: 1, money: 16)

    expect(sheet.abilities.pluck(:save)).to eq %w[Advantage Normal Disadvantage Normal]
    expect(sheet.skills).to include(['Might', 'STR', '+10'])
    expect(sheet.resources).to include(['Wounds', 2, 6], ['Hit dice (d12)', 3, 4])
    expect(sheet.details).to include(['Money', 16])
    expect(sheet.spells).to be_empty
    expect(pages).to eq 1
  end

  it 'keeps the active direbeast attacks, their level scaling and the form name', :aggregate_failures do
    character.data.assign_attributes(main_class: 'stormshifter', direbeast_form: 'fearsome')

    expect(sheet.identity[:details]).to include('Fearsome')
    expect(sheet.attacks.first).to include(name: 'Gore', damage: '1d6+4', bonus: 'Yes')
    expect(sheet.attacks.first[:details]).not_to include('<')
  end

  it 'honors shield display and uses item prices without inventing weights', :aggregate_failures do
    item = create(:item, type: 'Nimble::Item', kind: 'shield', info: { ac: 2 }, data: { price: 18 })
    create(:character_item, item: item, character: character, states: Character::Item.default_states.merge('hands' => 1))

    expect(sheet.metrics.first[:value]).to eq 4
    character.data.separate_shield = true
    expect(sheet.metrics.first[:value]).to eq '2 / 2'
    expect(sheet.equipment.rows.first).to include(price: 18)
    expect(pages).to eq 2
  end

  it 'uses the available school, learned utility and class spells without duplicating feats', :aggregate_failures do
    character.data.assign_attributes(main_class: 'mage', mana_spent: 1, learned_spells: { 'wind' => ['breeze'] })
    info = { level: 1, dice_count: '2', dice_size: 6, damage_bonus: 'key', time: '1,a', range: 'level + 1' }
    fire = spell('Flame', info: info)
    create(:character_feat, character: character, feat: fire, notes: 'At dawn')
    spell('Breeze', origin: :utility_spell, origin_value: 'wind', info: { level: 0 })
    spell('Storm', origin_value: 'wind', origin_values: ['mage'])
    spell('Secret', info: { secret: true })
    spell('Old', info: { retired: true })
    spell('Higher', info: { level: 3 })
    spell('Other', origin_value: 'wind')

    expect(sheet.spells.rows.pluck(:name)).to eq %w[Breeze Flame Storm]
    expect(sheet.spells.rows.second).to include(roll: '2d6+1', time: '1 act.', range: '5 sq.', details: 'At dawn')
    expect(sheet.resources).to include(['Mana', 3, 4])
    expect(sheet.feats).to be_empty
    %i[en ru es].each { |locale| expect(pages(locale)).to eq 2 }
  end

  it 'calculates feat limits and preserves refresh labels and feat notes', :aggregate_failures do
    feat = spell('Flare', origin: :class, origin_value: 'mage', info: { limit: 'level' }, limit_refresh: :field_rest)
    create(:character_feat, character: character, feat: feat, used_count: 1, notes: 'Reserve')

    expect(sheet.feats.rows(21).first).to include(details: '3 / 4 · Field rest', notes: 'Reserve')
    expect(pages).to eq 2
  end

  it 'shows the available dice and their recorded results' do
    feat = spell('Tactics', origin: :class, dices: { limit: '2', value: 'hit_die' })
    create(:character_feat, character: character, feat: feat, dices: [3, 5])

    expect(sheet.feats.rows(21).first[:details]).to eq '2d12 · 3, 5'
  end
end
