# frozen_string_literal: true

describe SheetsContextV2::Pdf::Dc20::Sheet do
  subject(:sheet) { described_class.new(character) }

  let(:character) { Dc20::Character.find(create(:dc20_character).id) }

  around { |example| I18n.with_locale(:en) { example.run } }

  def render_pages(locale=:en)
    pdf = SheetsContextV2::Pdf::Generate.new.call(character: character, locale: locale)
    CombinePDF.parse(pdf).pages
  end

  def equip(item)
    create(:character_item, character: character, item: item, states: Character::Item.default_states.merge('hands' => 1))
  end

  it 'pairs attributes and saves with prime, combat mastery and all defense thresholds', :aggregate_failures do
    character.data.save_bonuses = { 'mig' => 1 }

    expect(sheet.prime[:value]).to eq '+1'
    expect(sheet.mastery[:value]).to eq '+2'
    expect(sheet.abilities).to include({ label: 'Might', value: '+1', save: '+4' })
    expect(sheet.defenses).to eq [['Precision defense', 12, 17, 22], ['Area defense', 12, 17, 22]]
  end

  it 'prints resource maxima, health thresholds and gold without adding unused sections', :aggregate_failures do
    character.data.money = 42

    expect(sheet.resources).to include(['HP', 1, 14], ['Stamina', 0, 3], ['Rest', 0, 14])
    expect(sheet.resources.map(&:first)).not_to include('Mana', 'Grit')
    expect(sheet.thresholds).to include(['Bloodied', 7], ['Well bloodied', 4], ['Death threshold', -3])
    expect(sheet.details).to include(['Gold', 42])
    expect(render_pages.size).to eq 1
  end

  it 'uses the decorated bonuses and effective ranks in skills, trades and passive checks', :aggregate_failures do
    character.data.skill_levels = { 'stealth' => 2 }
    character.data.trade_knowledge = { 'Painting' => 'agi' }
    character.data.trade_levels = { 'Painting' => 1 }
    character.data.conditions_v2 = { 'exhaustion' => 1 }

    expect(sheet.skills).to include(['Stealth', 'Agi', 2, '+4'])
    expect(sheet.passive).to include(['Stealth', 14])
    expect(sheet.trades(limit: 10)).to include(['Painting', 'Agi', 1, '+2'])
  end

  it 'shows heavy, brutal and critical damage for weapons' do
    equip(create(:dc20_item, :short_sword))

    expect(sheet.attacks).to include(include(bonus: '+3', damage: 1, details: include('Heavy 2 · Brutal 3 · Crit. +1')))
  end

  it 'lists maneuvers with their costs, limits and object notes', :aggregate_failures do
    feat = create(:dc20_maneuver, price: { ap: 1, sp: 1 }, info: { limit: '3', range: 2 }, limit_refresh: 'turn')
    create(:character_feat, character: character, feat: feat, used_count: 1, notes: 'Counter')
    create(:character_feat, character: character, feat: create(:dc20_feat, kind: 'hidden'))

    expect(sheet.feats.rows(21)).to contain_exactly(
      include(cost: '1 AP, 1 SP', details: '2 / 3 · Turn · 2 sp.', notes: 'Counter')
    )
    expect(render_pages.size).to eq 2
  end

  it 'uses gold and prices instead of weight and keeps equipment notes', :aggregate_failures do
    character.data.money = 315
    equip(create(:dc20_item, :healing_potion)).update!(notes: 'For allies')

    expect(sheet.equipment.rows).to contain_exactly(include(price: 10, notes: 'For allies', quantity: 1))
    expect(sheet.equipment.summary).to eq [{ label: 'Gold', value: 315 }]
    expect(sheet.details.map(&:first)).not_to include('Gold')
  end

  it 'prints learned spells with their focus effects without duplicating them in feats', :aggregate_failures do
    character.data.combat_expertise = ['focuses']
    focus = create(:dc20_item, :grimoire, info: { features: %w[Long-Ranged Reach] })
    equip(focus)
    info = { school: 'invocation', range: 5, duration: '1,m', sustained: true }
    spell = create(:dc20_spell, price: { ap: 1, mp: 2 }, info: info)
    create(:character_feat, character: character, feat: spell, notes: 'Use at dusk')
    create(:character_feat, character: character, feat: create(:dc20_spell, info: { retired: true }))

    expect(sheet.feats).to be_empty
    expect(sheet.spells.rows).to contain_exactly(
      include(cost: '1 AP, 2 MP', range: '15 sp.', duration: '1 min', details: 'Sustained · Use at dusk')
    )
    expect(sheet.spells.summaries.first[:slots]).to be_empty
    expect(sheet.spells.summaries.first[:fields].map(&:first)).not_to include('Mana')
    expect(sheet.spells.summaries.first[:fields]).to include(['Spell attack', '+5'], ['Mana limit', 2])
  end

  it 'keeps one page per section with many trades and spells in each locale', :aggregate_failures do
    character.data.trade_knowledge = 30.times.to_h { |index| ["Craft #{index}", 'agi'] }
    create(:character_feat, character: character, feat: create(:dc20_feat))
    equip(create(:dc20_item, :short_sword))
    60.times { create(:character_feat, character: character, feat: create(:dc20_spell)) }

    %i[en ru es].each do |locale|
      expect(render_pages(locale).size).to eq 4
    end
  end

  it 'uses active wild form health, attacks and feat notes on the same sheet', :aggregate_failures do
    form = create(:dc20_wild_form, parent: character)
    character.data.wild_form = form.id
    create(:character_feat, character: form, feat: create(:dc20_wild_trait), notes: 'In this form')
    create(:character_feat, character: character, feat: create(:dc20_feat, slug: 'wild_form', origin_value: 'druid'))

    expect(sheet.identity[:details]).to include(form.name)
    expect(sheet.resources).to include(['HP', 3, 3])
    expect(sheet.attacks.first).to include(damage: 1)
    expect(sheet.feats.rows(21)).to include(include(notes: 'In this form'))
    expect(render_pages.size).to eq 2
  end

  it 'preserves legacy names that are missing from the catalog' do
    character.update!(data: { main_class: 'unknown', ancestries: %w[beastborn unknown] })

    expect(render_pages.size).to eq 1
  end
end
