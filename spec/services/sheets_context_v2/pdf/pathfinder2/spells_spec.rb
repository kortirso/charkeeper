# frozen_string_literal: true

describe SheetsContextV2::Pdf::Pathfinder2::Spells do
  let(:character) { Character.find(create(:pathfinder2_character).id) }
  let(:sheet) { SheetsContextV2::Pdf::Pathfinder2::Sheet.new(character) }
  let(:spells) { sheet.spells }

  def learn(name, rank, info: {}, price: {}, **attributes)
    feat = create(:feat, :pathfinder2, origin: 4, title: { en: name }, price: price, info: info.merge(level: rank))
    create(:character_feat, character: character, feat: feat, **attributes)
  end

  it 'shows one row for multiple preparations and counts spent slots at their actual ranks', :aggregate_failures do
    learn('Ward', 1, value: { '1' => { selected_count: 2, used_count: 1 }, '2' => { selected_count: 1 } })
    learn('Bolt', 1, value: { '1' => { selected_count: 1, used_count: 1 } })
    learn('Shield', 0, value: { '0' => { selected_count: 1 } })
    learn('Sleep', 1, ready_to_use: false)
    learn('Focus', 1, kind: 'focus', value: { '1' => { selected_count: 1, used_count: 1 } })

    I18n.with_locale(:ru) do
      expect(spells.rows.pluck(:name)).to eq %w[Focus Shield Bolt Ward]
      expect(spells.rows.pluck(:rank)).to eq ['Фок', 0, 1, 1]
      expect(spells.rows.pluck(:marks)).to eq [0, 0, 4, 4]
      expect(spells.rows.last[:details]).to eq 'Круги 1, 2'
      expect(spells.summaries.first[:slots]).to eq [{ rank: 1, maximum: 3, spent: 2 }, { rank: 2, maximum: 3, spent: 0 }]
    end
  end

  it 'omits the spell page when a prepared caster has only unprepared spells', :aggregate_failures do
    learn('Study', 1, ready_to_use: false, value: { '1' => { selected_count: 0 } })
    learn('Unprepared', 2, ready_to_use: true, value: { '2' => { selected_count: 0 } })
    learn('Light', 0)
    expect(spells).to be_empty
    expect(CombinePDF.parse(SheetsContextV2::Pdf::Generate.new.call(character: character)).pages.size).to eq 1
  end

  it 'keeps the rank tracker when a spontaneous caster has spent slots but no spells left', :aggregate_failures do
    character.data.main_class = 'bard'
    character.data.spent_spell_slots = { '1' => 1 }
    expect(spells.rows).to be_empty
    expect(spells).not_to be_empty
    expect(spells.summaries.first[:slots].first[:spent]).to eq 1
  end

  it 'allows granted spells without a spellbook and keeps all focus spells before cantrips' do
    character.data.main_class = 'fighter'
    learn('Gift', 1, kind: 'additional')
    learn('Light', 0, kind: 'innate')
    learn('Ward', 1, kind: 'focus')
    learn('Charm', 0, kind: 'focus')
    expect(spells.rows.pluck(:name, :marks)).to eq [['Charm', 0], ['Ward', 0], ['Light', 0], ['Gift', 4]]
  end

  it 'uses the shared pool for a spontaneous caster without inventing per-spell limits', :aggregate_failures do
    character.data.main_class = 'bard'
    character.data.spent_spell_slots = { '1' => 2 }
    learn('Song', 1, value: { 'signature' => true, '1' => { selected_count: 1 } })

    I18n.with_locale(:en) do
      expect(spells.rows.first).to include(marks: 4, details: 'Signature')
      expect(spells.summaries.first[:slots].first).to eq(rank: 1, maximum: 3, spent: 2)
    end
  end

  it 'keeps the archetype pool separate from prepared class slots', :aggregate_failures do
    character.data.archetypes = { 'bard' => 1 }
    character.data.spent_archetype_spell_slots = { 'bard' => { '1' => 1 } }
    create(:character_feat, character: character, feat: create(:feat, :pathfinder2, slug: 'basic_bard_spellcasting'))
    learn('Song', 1, prepared_by: 'bard', value: { '1' => { selected_count: 1 } })

    I18n.with_locale(:en) do
      expect(spells.rows.first).to include(details: 'Bard', marks: 4)
      expect(spells.summaries.map { |summary| summary[:slots].first[:spent] }).to eq [0, 1]
    end
  end

  it 'formats spell stats and notes and excludes descriptions and enhancements', :aggregate_failures do
    info = {
      range: '30, ft', duration: '1,m', defense: 'will', sustained: true,
      area: { ru: 'Конус' }, enhancements: ['Secret']
    }
    learn('Wind', 1, info: info, price: { a: 2 }, notes: 'В горах', ready_to_use: true)
    character.notes.create!(title: 'Private', value: 'Secret')

    I18n.with_locale(:ru) do
      expect(spells.rows.first).to include(
        name: 'Wind', cost: '2 Д', range: '30 фт', duration: '1 мин', defense: 'Воля',
        target: 'Конус', details: 'Поддержание · В горах'
      )
      expect(spells.rows.first.keys).not_to include(:description, :enhancements)
    end
  end

  it 'includes innate spells granted by feats with their computed uses and attack', :aggregate_failures do
    create(:feat, :pathfinder2, origin: 4, slug: 'light', info: { level: 1 }, title: { en: 'Light' })
    feature = create(:feat, :pathfinder2, info: { static_spells: { light: { limit: 2 } } })
    create(:character_feat, character: character, feat: feature)

    I18n.with_locale(:en) do
      expect(spells.rows.first).to include(name: 'Light', marks: 4)
      expect(spells.rows.first[:details]).to include('Innate', 'Attack +6, DC 16', '×2')
    end
  end

  it 'renders a single spell page with no empty rank tracker for an innate-only character', :aggregate_failures do
    character.data.main_class = 'fighter'
    learn('Light', 0, kind: 'innate')
    expect(spells.summaries.first[:slots]).to be_empty
    pdf = SheetsContextV2::Pdf::Pathfinder2::Template.new.render_sheet(sheet)
    expect(CombinePDF.parse(pdf).pages.size).to eq 2
  end

  it 'keeps the tracker and reports overflow on a single spell page', :aggregate_failures do
    learn('Light', 1, notes: 'Note ' * 20, value: { '1' => { selected_count: 6, used_count: 2 } })
    allow(spells).to receive(:rows).and_return(Array.new(80, spells.rows.first))
    template = SheetsContextV2::Pdf::Pathfinder2::Template.new
    allow(template).to receive(:spell_overflow).and_call_original
    allow(template).to receive(:rank_track).and_call_original
    pages = CombinePDF.parse(template.render_sheet(sheet)).pages

    expect(pages.size).to eq 2
    expect(pages.last[:MediaBox].map(&:round)).to eq [0, 0, 595, 842]
    expect(template).to have_received(:spell_overflow).with(be_between(1, 79), 80, anything)
    expect(template).to have_received(:rank_track).twice
  end
end
