# frozen_string_literal: true

describe CharactersContext::Dc20::Talents::AddCommand do
  subject(:command) { described_class.new }

  before { Dc20Catalog.load_feats }

  it 'rejects a retired multiclass feature even when requested directly', :aggregate_failures do
    character = Dc20::Character.find(create(:dc20_character).id)
    talent = Dc20::Feat.create!(slug: 'multiclass', origin: 'talent', kind: 'static')
    retired = Dc20::Feat.find_by!(slug: 'battlecry')
    expect(command.call(character: character, talent: talent, feat: retired)).to have_key(:errors)
    expect(character.reload.feats).to be_empty
  end

  it 'allows Grit only once and restores the spent points on a long rest', :aggregate_failures do
    character = Dc20::Character.find(create(:dc20_character).id)
    talent = Dc20::Feat.find_by!(slug: 'grit')
    expect(character.decorator.grit_points['max']).to eq 0
    command.call(character: character, talent: talent)
    expect(character.reload.decorator.grit_points).to eq('current' => 4, 'max' => 4)
    character.data.grit_points = { 'current' => 1 }
    character.save!
    expect(command.call(character: character, talent: talent)).to have_key(:errors)
    expect(character.reload.data.grit_points['current']).to eq 1
    CharactersContext::Dc20::Rest::PerformCommand.new.call(character: character, value: 'complete_long')
    expect(character.reload.data.grit_points['current']).to eq 4
  end

  it 'grants Healthy at level six and keeps the separate wild form feature', :aggregate_failures do
    form = Dc20::Feat.find_by!(slug: 'healthy', origin: 'wild_form')
    character = Dc20::Character.find(create(:dc20_character).id)
    talent = Dc20::Feat.find_by!(slug: 'talent_healthy')
    expect(command.call(character: character, talent: talent)).to have_key(:errors)
    character.data.level = 6
    character.save!
    maximum = character.decorator.health['max']
    command.call(character: character, talent: talent)
    expect(character.reload.decorator.health['max']).to eq(maximum + 6)
    expect(form.reload.modifiers).to be_empty
    expect(form.info.fetch('price')).to eq 1
  end
end
