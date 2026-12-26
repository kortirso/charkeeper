# frozen_string_literal: true

describe SheetsContext::Pdf::Dc20::Template do
  let(:character) { Dc20::Character.find(create(:dc20_character).id) }

  it 'renders the original sheet for a character without an ancestry list' do
    pdf = SheetsContext::Pdf::Generate.new.call(character: character)
    expect(CombinePDF.parse(pdf).pages.size).to eq 3
  end

  it 'renders legacy ancestry and class names missing from the current catalog' do
    character.update!(data: { main_class: 'unknown', ancestries: %w[beastborn unknown] })
    pdf = SheetsContext::Pdf::Generate.new.call(character: character)
    expect(CombinePDF.parse(pdf).pages.size).to eq 3
  end
end
