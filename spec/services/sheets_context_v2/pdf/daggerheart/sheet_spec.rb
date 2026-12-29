# frozen_string_literal: true

describe SheetsContextV2::Pdf::Daggerheart::Sheet do
  subject(:sheet) { described_class.new(character) }

  let(:character) { Daggerheart::Character.find(create(:character, :daggerheart).id) }

  around { |example| I18n.with_locale(:en) { example.run } }

  def render_pages(locale=:en)
    pdf = SheetsContextV2::Pdf::Generate.new.call(character: character, locale: locale)
    CombinePDF.parse(pdf).pages
  end

  def add_card(ready:, **attributes)
    feat = create(:daggerheart_feat, origin: 7, origin_value: 'codex', info: { type: 'spell', recall: 0 },
                                     description: { en: 'Deal {{value}} damage.' },
                                     description_eval_variables: { value: 'level + 1' }, limit_refresh: nil, **attributes)
    create(:character_feat, character: character, feat: feat, ready_to_use: ready, notes: 'At dusk')
  end

  it 'shows marked tracks and counts lost Hope slots once without disclosing scars', :aggregate_failures do
    character.data.assign_attributes(scars: ['Private'], health_marked: 2, stress_marked: 3, hope_marked: 4, money: 47)

    expect(sheet.tracks.map { |row| row.take(3) }).to eq(
      [['Wounds', 2, 5], ['Stress', 3, 6], ['Hope', 4, 5], ['Armor slots', 0, 0]]
    )
    expect(sheet.tracks[2].last).to eq %i[marked marked marked marked empty scar]
    expect(sheet.tracks.last.last).to eq Array.new(12, :inactive)
    expect(sheet.details).to include(['Scars', 1], ['Coins', 47])
    expect(sheet.details.flatten).not_to include('Private')
    expect(sheet.thresholds.map(&:second)).to eq ['1–3', '4–7', '8+']
    expect(render_pages.size).to eq 1
  end

  it 'distinguishes marked, available and inactive slots on all three twelve-slot tracks', :aggregate_failures do
    character.data.assign_attributes(health_max: 7, stress_max: 7, health_marked: 3, stress_marked: 3, spent_armor_slots: 3)
    create(:character_bonus, bonusable: character, value: { armor_score: { type: 'add', value: 7 } })

    slots = %i[marked marked marked empty empty empty empty inactive inactive inactive inactive inactive]
    expect(sheet.tracks.values_at(0, 1, 3).map(&:last)).to all(eq(slots))
    expect(sheet.tracks[2].last).to eq %i[marked marked empty empty empty empty]
  end

  context 'with the extra Hope slot from a Beastbound companion' do
    before do
      create(:character_companion, :daggerheart, character: character, data: { leveling: { light: 1 } })
      character.reload.data.assign_attributes(main_class: 'ranger', subclasses: { 'ranger' => 'beastbound' })
    end

    it 'keeps seven Hope slots together and splits twelve-slot tracks into two rows of six' do
      character.data.assign_attributes(health_max: 12, stress_max: 12, spent_armor_slots: 12)
      create(:character_bonus, bonusable: character, value: { armor_score: { type: 'add', value: 12 } })
      template = SheetsContextV2::Pdf::Daggerheart::Template.new
      positions = []
      allow(template).to receive(:draw_mark).and_wrap_original do |original, *args|
        positions << args.second
        original.call(*args)
      end

      template.render_sheet(sheet)

      expect(positions.tally.values).to eq [6, 6, 6, 6, 7, 6, 6]
    end

    it 'keeps the seventh slot visible as a scar when only six are available' do
      character.data.scars = ['Private']

      expect(sheet.tracks).to include(['Hope', 2, 6, %i[marked marked empty empty empty empty scar]])
    end
  end

  it 'uses the chosen spellcast trait and lists experience bonuses', :aggregate_failures do
    character.data.spellcast_trait = 'agi'
    character.data.experience = [{ 'exp_name' => 'Sailor', 'exp_level' => 3 }]

    expect(sheet.traits).to include({ label: 'Agility', value: '+2', primary: true })
    expect(sheet.experiences).to eq [['Sailor', '+3']]
    expect(sheet.details).to include(['Spellcast', 'Agility +2'])
  end

  it 'reuses equipment groups with tiers, four money units and weapon damage', :aggregate_failures do
    character.data.money = 1234
    info = { tier: 2, trait: 'agi', damage: 'd8', damage_bonus: 2, damage_type: 'physical', range: 'very close' }
    item = create(:item, :daggerheart, name: { en: 'Blade' }, kind: 'primary weapon', info: info)
    create(:character_item, character: character, item: item, notes: 'Silver',
                            states: Character::Item.default_states.merge('hands' => 1))

    expect(sheet.attacks).to include(include(name: 'Blade', damage: '2d8+2', bonus: '+2', range: 'Very close'))
    expect(sheet.equipment.rows).to contain_exactly(include(tier: 2, quantity: 1, notes: 'Silver'))
    expect(sheet.equipment.summary.pluck(:value)).to eq [1, 2, 3, 4]
    expect(render_pages.size).to eq 2
  end

  it 'separates cards from feats and resolves descriptions without applying vault bonuses', :aggregate_failures do
    create(:character_feat, character: character, feat: create(:daggerheart_feat, limit_refresh: 2), used_count: 0)
    add_card(ready: true, title: { en: 'Mirror' })
    add_card(ready: false, title: { en: 'Flash' }, modifiers: { agi: { type: 'add', value: 4 } })

    groups = sheet.cards.groups(21)
    expect(groups[:loadout]).to contain_exactly(include(title: 'Mirror', details: 'Codex 1 · Spell', cost: 'Recall 0'))
    expect(groups[:vault]).to contain_exactly(include(title: 'Flash', notes: 'At dusk', description: 'Deal 5 damage.'))
    expect(sheet.feats.rows(21)).to contain_exactly(include(title: 'Rally', details: '1 / 1 · Session'))
    expect(sheet.traits.first[:value]).to eq '+2'
    expect(sheet.card_stats).to include(['Domain cards', '2 / 5'], ['Loadout', '1 / 5'], ['Vault', 1])
    expect(render_pages.size).to eq 3
  end

  it 'prints just the vault for a non-caster and skips obsolete links', :aggregate_failures do
    character.data.subclasses = {}
    add_card(ready: false)
    add_card(ready: false, origin_value: '')

    expect(sheet.cards.groups(21).keys).to eq [:vault]
    expect(sheet.card_stats).to eq [['Domain cards', '1 / 5'], ['Loadout', '0 / 5'], ['Vault', 1]]
    expect(render_pages.size).to eq 2
  end

  it 'fits five active and thirteen stored cards with long descriptions on one A4 page', :aggregate_failures do
    18.times do |index|
      add_card(ready: index < 5, title: { en: "Card #{index}" }, description: { en: 'Long rules text. ' * 60 })
    end

    expect(sheet.cards.groups(21).transform_values(&:size)).to eq(loadout: 5, vault: 13)
    %i[en ru es].each do |locale|
      pages = render_pages(locale)
      expect(pages.size).to eq 2
      expect(pages.last[:MediaBox].map(&:round)).to eq [0, 0, 595, 842]
    end
  end

  it 'counts every card while prioritizing the loadout on an overflowing sheet', :aggregate_failures do
    17.times { add_card(ready: false) }
    5.times { add_card(ready: true) }

    expect(sheet.cards.size).to eq 22
    expect(sheet.cards.groups(21).transform_values(&:size)).to eq(loadout: 5, vault: 16)
    expect(render_pages.size).to eq 2
  end
end
