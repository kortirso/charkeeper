# frozen_string_literal: true

describe SheetsContextV2::Pdf::FeatLayout do
  it 'keeps a short list entirely in the left column' do
    rows = Array.new(4) { { lines: ['Text'] } }

    expect(described_class.new(rows, 700).columns).to eq([rows])
  end

  it 'fills the left column to the last complete feat before starting the right', :aggregate_failures do
    rows = [1, 2, 1, 2].map { |count| { lines: Array.new(count, 'Text') } }
    rows.first[:notes] = 'Note'
    available = (3 * (described_class::TITLE + described_class::GAP)) + (5 * described_class::LINE)

    layout = described_class.new(rows, available)

    expect(layout.columns.map { |column| column.pluck(:line_count) }).to eq [[1, 2, 1], [2]]
    expect(described_class.new(rows, available - 1).columns.map(&:size)).to eq [2, 2]
  end

  it 'flows feats without descriptions down the left column first' do
    rows = Array.new(5) { { lines: [] } }

    expect(described_class.new(rows, 90).columns.map(&:size)).to eq [4, 1]
  end

  it 'reserves space for every feat and keeps both columns inside the page', :aggregate_failures do
    rows = Array.new(21) do |index|
      { title: "Feat #{index}", details: '2 / 3', notes: 'Note', lines: Array.new(30, 'Text') }
    end
    layout = described_class.new(rows, 674)

    expect(layout.columns.size).to eq 2
    expect(layout.columns.flatten.pluck(:title)).to eq rows.pluck(:title)
    expect(layout.columns.flatten.pluck(:line_count)).to all(be_positive)
    layout.columns.each do |column|
      expect(column.sum { |row| layout.height(row) }).to be <= 674
    end
  end

  it 'gives unused space to longer descriptions without splitting a feat across columns' do
    rows = [1, 8, 1, 8].map { |count| { lines: Array.new(count, 'Text') } }
    layout = described_class.new(rows, (2 * (described_class::TITLE + described_class::GAP)) + (6 * described_class::LINE))

    expect(layout.columns.map { |column| column.pluck(:line_count) }).to eq [[1, 5], [1, 5]]
  end
end
