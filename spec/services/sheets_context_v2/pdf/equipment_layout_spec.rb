# frozen_string_literal: true

describe SheetsContextV2::Pdf::EquipmentLayout do
  it 'starts two new columns for each location and preserves reading order', :aggregate_failures do
    hands = %w[Knife Staff].map { |name| { location: 'Hands', name: name } }
    bag = %w[Book Chalk Rope].map { |name| { location: 'Bag', name: name } }
    layout = described_class.new(hands + bag, 600)

    expect(layout.groups.pluck(:location)).to eq %w[Hands Bag]
    expect(layout.groups.pluck(:columns)).to eq [[[hands.first], [hands.last]], [bag.first(2), bag.last(1)]]
  end

  it 'allocates extra space only for notes and balances columns by height', :aggregate_failures do
    noted = Array.new(3) { |i| { location: 'Bag', name: "Wand #{i}", notes: 'Magic' } }
    plain = Array.new(5) { |i| { location: 'Bag', name: "Torch #{i}" } }
    layout = described_class.new(noted + plain, 600)

    expect(layout.height_of(plain.first)).to eq layout.row_height
    expect(layout.height_of(noted.first)).to be > layout.row_height
    expect(layout.groups.first[:columns]).to eq [noted, plain]
  end

  it 'stops at the first row that cannot fit, without orphan headings', :aggregate_failures do
    rows = Array.new(8) { |i| { location: 'Bag', name: "Item #{i}" } }
    rows << { location: 'Storage', name: 'Tent' }
    layout = described_class.new(rows, described_class::HEADER_HEIGHT + (3 * described_class::ROW_HEIGHTS.min))

    expect(layout.shown).to eq 6
    expect(layout.groups.pluck(:location)).to eq ['Bag']
    expect(layout.groups.first[:columns].flatten).to eq rows.first(6)
  end
end
