# frozen_string_literal: true

describe SheetsContextV2::Pdf::RowLayout do
  let(:weapons) { Array.new(14) { |index| { name: "Weapon #{index}", details: 'Piercing' } } }

  it 'reserves space for the remaining count while fitting eleven complete DC20 attacks', :aggregate_failures do
    layout = described_class.attacks(weapons, 277)

    expect(layout.rows).to eq weapons.first(11)
    expect(layout.extra).to eq 3
    expect(layout.rows.sum { |row| layout.height_of(row) } + layout.overflow_height).to be <= 277
  end

  it 'uses the whole table when the final attack fits exactly', :aggregate_failures do
    layout = described_class.attacks(weapons, 336)

    expect(layout.rows).to eq weapons
    expect(layout.overflow_height).to be_zero
  end

  it 'keeps short lists compact and skips blank detail lines', :aggregate_failures do
    rows = [weapons.first, { name: 'Fist', details: '' }]
    layout = described_class.attacks(rows, 400)

    expect(layout.height_of(rows.first)).to eq 32
    expect(layout.height_of(rows.last)).to eq 22
  end

  it 'retains the spell row spacing and reserves the spell overflow message', :aggregate_failures do
    layout = described_class.spells([{ details: 'Fire' }, {}, {}, {}], 50)

    expect(layout.rows.size).to eq 2
    expect(layout.height_of(layout.rows.first)).to eq 22
    expect(layout.overflow_height).to eq 15
  end
end
