# frozen_string_literal: true

describe SheetsContextV2::Pdf::Pathfinder2::Equipment do
  let(:character) { Character.find(create(:pathfinder2_character).id) }
  let(:equipment) { described_class.new(character, capacity: 7) }

  it 'groups positive quantities by location and sorts by displayed name' do
    torch = create(:item, :pathfinder2, data: { weight: 0 })
    wand = create(:item, :pathfinder2, slug: 'wand', charges: 3)
    create(:character_item, item: torch, character: character, states: { hands: 2, equipment: 0, storage: 3 })
    create(:character_item, item: wand, character: character, name: 'Жезл', states: { hands: 1 },
                            notes: '  После отдыха  ', charges: 0)

    I18n.with_locale(:ru) do
      expect(equipment.rows).to match(
        [
          include(location: 'В руках', name: 'Жезл', quantity: 1, notes: 'После отдыха', charges: '0 / 3'),
          include(location: 'В руках', name: 'Факел', quantity: 2, weight: 'Л'),
          include(location: 'В хранилище', name: 'Факел', quantity: 3, weight: 'Л')
        ]
      )
    end
  end

  it 'combines light items across carried locations and excludes storage and items without weight' do
    character.data.money = 4378
    [[0, { equipment: 6 }], [0, { backpack: 5, storage: 9 }], [2, { hands: 2, storage: 1 }],
     [nil, { backpack: 10 }]].each_with_index do |(weight, states), index|
      item = create(:item, :pathfinder2, slug: "item#{index}", data: { weight: weight })
      create(:character_item, item: item, character: character, states: states)
    end

    I18n.with_locale(:ru) do
      expect(equipment.summary.pluck(:value)).to eq [43, 7, 8, '5 / 7']
    end
  end

  it 'keeps coins on the overview when all item quantities are zero', :aggregate_failures do
    create(:character_item, item: create(:item, :pathfinder2), character: character)
    character.data.money = 123

    I18n.with_locale(:ru) do
      sheet = SheetsContextV2::Pdf::Pathfinder2::Sheet.new(character)
      expect(sheet.details).to include(['Монеты', 'Золото 1 · Серебро 2 · Медь 3'])
      pdf = SheetsContextV2::Pdf::Pathfinder2::Template.new.render_sheet(sheet)
      expect(CombinePDF.parse(pdf).pages.size).to eq 1
    end
  end

  it 'adds a single A4 equipment page in each supported language', :aggregate_failures do
    create(:character_item, item: create(:item, :pathfinder2), character: character, states: { storage: 1 })
    %w[en ru es].each do |locale|
      pdf = SheetsContextV2::Pdf::Generate.new.call(character: character, locale: locale)
      pages = CombinePDF.parse(pdf).pages
      expect(pages.size).to eq 2
      expect(pages.last[:MediaBox].map(&:round)).to eq [0, 0, 595, 842]
    end
  end

  it 'reports overflow without starting a continuation page', :aggregate_failures do
    sheet = SheetsContextV2::Pdf::Pathfinder2::Sheet.new(character)
    rows = Array.new(100) { |i| { location: 'In backpack', name: "Item #{i}", quantity: 1, notes: 'Long note ' * 50 } }
    allow(sheet.equipment).to receive(:rows).and_return(rows)
    template = SheetsContextV2::Pdf::Pathfinder2::Template.new
    allow(template).to receive(:label).and_call_original

    pdf = template.render_sheet(sheet)
    expect(CombinePDF.parse(pdf).pages.size).to eq 2
    expect(template).to have_received(:label).with(:shown, shown: be_between(1, 99), total: 100)
  end
end
