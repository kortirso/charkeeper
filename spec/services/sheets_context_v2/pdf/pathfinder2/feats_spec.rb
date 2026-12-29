# frozen_string_literal: true

describe SheetsContextV2::Pdf::Pathfinder2::Feats do
  let(:character) { Character.find(create(:pathfinder2_character).id) }
  let(:sheet) { SheetsContextV2::Pdf::Pathfinder2::Sheet.new(character) }

  def add_feat(attributes, **values)
    feat = create(:feat, :pathfinder2, **attributes)
    create(:character_feat, character: character, feat: feat, **values)
  end

  it 'uses the calculated description, action cost, chosen options, remaining uses and only the feat note' do
    character.notes.create!(title: 'Private', value: 'Secret')
    attributes = {
      kind: 4, title: { ru: 'Защита' }, description: { ru: 'Даёт **бонус** +{{bonus}}.' },
      options: { ice: { ru: 'Лёд' }, fire: { en: 'Fire' } }, price: { a: 2 },
      description_eval_variables: { limit: '3', bonus: '1 + 1' }, limit_refresh: 1
    }
    add_feat(attributes, used_count: 1, value: %w[ice fire], notes: '  До привала  ')

    I18n.with_locale(:ru) do
      expect(sheet.feats.rows(21)).to eq(
        [{
          title: 'Защита', cost: '2 действия', description: 'Даёт бонус +2.',
          details: '2 / 3 · Длинный отдых · Лёд, Fire', notes: 'До привала'
        }]
      )
    end
  end

  it 'keeps the system order, including passive feats but excluding spells, hidden and unavailable feats' do
    add_feat({ origin: 3, kind: 1, title: { en: 'Class' } })
    add_feat({ origin: 0, title: { en: 'General' } })
    add_feat({ kind: 2 })
    add_feat({ origin: 4 }, ready_to_use: true)
    add_feat({}, ready_to_use: false)

    I18n.with_locale(:en) do
      expect(sheet.feats.rows(21).pluck(:title)).to eq %w[General Class]
    end
  end

  it 'matches the app for exhausted and uncapped uses', :aggregate_failures do
    add_feat({ origin: 0, description_eval_variables: { limit: '2' }, limit_refresh: 0, price: { r: 1 } }, used_count: nil)
    add_feat({ origin: 1, description_eval_variables: { limit: '0' } }, used_count: -3)

    I18n.with_locale(:en) do
      rows = sheet.feats.rows(21)
      expect(rows.first).to include(cost: 'Reaction', details: '0 / 2 · Short rest')
      expect(rows.last[:details]).to eq '3'
    end
  end

  it 'renders only the overview and spell page when the only feature is a spell', :aggregate_failures do
    add_feat({ origin: 4 }, ready_to_use: true)
    expect(sheet.feats).to be_empty
    pdf = SheetsContextV2::Pdf::Generate.new.call(character: character)
    expect(CombinePDF.parse(pdf).pages.size).to eq 2
  end

  it 'prints one feat page before equipment, including a feat with no description', :aggregate_failures do
    add_feat({ description: {}, price: { a: 1 } }, notes: 'At dawn')
    create(:character_item, item: create(:item, :pathfinder2), character: character, states: { backpack: 1 })
    template = SheetsContextV2::Pdf::Pathfinder2::Template.new
    allow(template).to receive(:feat_columns).and_call_original
    allow(template).to receive(:inventory_table).and_call_original

    pdf = I18n.with_locale(:es) { template.render_sheet(sheet) }
    expect(CombinePDF.parse(pdf).pages.size).to eq 3
    expect(template).to have_received(:feat_columns).ordered
    expect(template).to have_received(:inventory_table).ordered
  end

  it 'prints the first 21 feats on one A4 page and reports the 22nd', :aggregate_failures do
    22.times do |index|
      add_feat(
        { title: { en: "Feat #{index}" }, description: { en: 'Long description. ' * 100 }, created_at: index.seconds.from_now,
          price: { a: 3 }, description_eval_variables: { limit: '4' }, limit_refresh: 1 },
        notes: 'Reminder ' * 30, used_count: 3
      )
    end
    template = SheetsContextV2::Pdf::Pathfinder2::Template.new
    allow(template).to receive(:feat_block).and_call_original
    allow(template).to receive(:feat_overflow).and_call_original
    pdf = I18n.with_locale(:en) { template.render_sheet(sheet) }

    pages = CombinePDF.parse(pdf).pages
    expect(pages.size).to eq 2
    expect(pages.last[:MediaBox].map(&:round)).to eq [0, 0, 595, 842]
    expect(template).to have_received(:feat_block).with(hash_including(line_count: be_positive)).exactly(21).times
    expect(template).to have_received(:feat_block).with(hash_including(title: 'Feat 20'))
    expect(template).to have_received(:feat_overflow).with(1)
  end
end
