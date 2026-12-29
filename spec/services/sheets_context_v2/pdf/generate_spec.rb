# frozen_string_literal: true

describe SheetsContextV2::Pdf::Generate do
  let(:character) { Character.find(create(:pathfinder2_character).id) }

  it 'renders one A4 page in each supported sheet language', :aggregate_failures do
    %w[en ru es].each do |locale|
      pages = CombinePDF.parse(described_class.new.call(character: character, locale: locale)).pages
      expect(pages.size).to eq 1
      expect(pages.first[:MediaBox].map(&:round)).to eq [0, 0, 595, 842]
    end
  end

  it 'uses the owner locale unless the link overrides it and restores the request locale', :aggregate_failures do
    character.user.update!(locale: 'ru')
    template = instance_double(SheetsContextV2::Pdf::Pathfinder2::Template)
    allow(SheetsContextV2::Pdf::Pathfinder2::Template).to receive(:new).and_return(template)
    allow(template).to receive(:render_sheet) { |sheet| sheet.skills.first.first }

    I18n.with_locale(:es) do
      expect(described_class.new.call(character: character)).to eq 'Акробатика'
      expect(described_class.new.call(character: character, locale: 'en')).to eq 'Acrobatics'
      expect(I18n.locale).to eq :es
    end
  end

  it 'includes training in skill totals and reports ranks separately from the result', :aggregate_failures do
    character.data.selected_skills = { 'acrobatics' => 2 }
    character.data.perception = 1
    character.data.saving_throws['will'] = 2

    I18n.with_locale(:en) do
      sheet = SheetsContextV2::Pdf::Pathfinder2::Sheet.new(character)
      expect(sheet.skills).to include(['Acrobatics', 'Dex', 2, '+11'], ['Arcana', 'Int', nil, '0'])
      expect(sheet.saves).to include(['Will', 'Wis', 2, '+11'])
      expect(sheet.metrics).to include({ label: 'Perception', value: '+9', rank: 1 })
    end
  end

  it 'sorts localized skills together with lore and omits internal scores and spell details', :aggregate_failures do
    character.data.lores = { 'lore1' => 'география', 'lore2' => 'Ёлки' }
    character.data.conditions_v2 = { 'slowed' => 1 }
    character.data.spell_dc = 1

    I18n.with_locale(:ru) do
      sheet = SheetsContextV2::Pdf::Pathfinder2::Sheet.new(character)
      expect(sheet.skills.map(&:first).first(7)).to eq %w[Акробатика Атлетика Воровство Выживание география Дипломатия Ёлки]
      expect(sheet.abilities).to include({ label: 'Ловкость', value: '+3', primary: false })
      expect(sheet.details).to be_empty
    end
  end

  it 'keeps core skills when additional lore would fill the sheet' do
    character.data.lores = (1..15).to_h { |index| ["lore#{index}", "Ancient Lore #{index}"] }

    I18n.with_locale(:en) do
      sheet = SheetsContextV2::Pdf::Pathfinder2::Sheet.new(character)
      expect(sheet.skills(limit: 26).map(&:first)).to include('Thievery', 'Ancient Lore 1')
    end
  end

  it 'counts remaining focus points without counting cantrips' do
    character.data.spent_spell_slots = { 'focus' => 1 }
    [0, 1, 2].each do |level|
      feat = create(:feat, :pathfinder2, origin: 4, info: { level: level })
      create(:character_feat, character: character, feat: feat, kind: 'focus')
    end

    I18n.with_locale(:en) do
      expect(SheetsContextV2::Pdf::Pathfinder2::Sheet.new(character).resources).to include(['Focus', 1, 2])
    end
  end

  it 'keeps one page with long labels, additional lore and more than eight attacks' do
    character.name = 'Long name ' * 35
    character.data.lores = (1..15).to_h { |index| ["lore#{index}", "Lore #{index}"] }
    info = { type: 'melee', group: 'knife', weapon_skill: 'simple', damage: '1d4', damage_type: 'pierce', tooltips: [] }
    8.times do |index|
      item = create(:item, :pathfinder2, kind: 'weapon', slug: "knife#{index}", info: info)
      create(:character_item, item: item, character: character)
    end

    pdf = described_class.new.call(character: character)
    expect(CombinePDF.parse(pdf).pages.size).to eq 1
  end
end
