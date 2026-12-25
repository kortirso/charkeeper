# frozen_string_literal: true

describe CharactersContext::Dc20::UpdateCommand do
  let(:pc) { Dc20::Character.find(create(:dc20_character).id) }
  let(:command) { described_class.new }

  before { pc.update!(data: { main_class: 'champion', guide_step: 1, health: { current: 9, temp: 0 } }) }

  def change(**attributes)
    command.call(character: pc, **attributes)
  end

  it 'includes ancestry bonuses in initial class resources', :aggregate_failures do
    traits = %w[draconic_protection darkvision draconic_resistance dragonborn_mana_increase]
    create(:dc20_ancestry_feat, slug: 'draconic_protection', origin_value: 'dragonborn', cost: 2)
    %w[darkvision draconic_resistance].each { |slug| create(:dc20_ancestry_feat, slug: slug, origin_value: 'dragonborn') }
    create(:dc20_ancestry_feat, slug: 'dragonborn_mana_increase', origin_value: 'dragonborn', bonuses: { max_mana_points: 1 })
    result = CharactersContext::Dc20::CreateCommand.new.call(
      user: pc.user, name: 'Sera', main_class: 'druid', ancestry_feats: { dragonborn: traits }
    ).fetch(:result)
    expect(result.reload.decorator.mana_points).to include('current' => 7, 'max' => 7)
    expect(result.data.language_levels).to eq('common' => 2)
    expect(result.data.guide_step).to eq 1
  end

  it 'checks the initial point buy and accepts a rolled total only once', :aggregate_failures do
    stats = { mig: 3, agi: 3, int: 2, cha: 1 }
    expect(change(abilities: stats)).to have_key(:errors)
    expect(change(abilities: stats, starting_rolls: [4, 3, 0, 0])).to have_key(:errors)
    expect(change(abilities: stats, starting_rolls: [3, 3, 3, 3])).to have_key(:errors)
    expect(change(abilities: stats, starting_rolls: [2, 2, 1, 0])).to have_key(:errors)
    expect(change(abilities: stats, starting_rolls: [3, 2, 2, 1])).to have_key(:result)
    expect(pc.reload.data.attribute_points).to eq 1
    expect(pc.data.health['current']).to eq 12
    expect(pc.data.rest_points['current']).to eq 12
    expect(pc.data.skill_points).to eq 6
    expect(change(abilities: stats, starting_rolls: [3, 2, 2, 1])).to have_key(:errors)
    expect(pc.reload.data.attribute_points).to eq 1
  end

  it 'allows a transfer to Prime after spending the rolled points', :aggregate_failures do
    rolls = [1, 0, 0, -1]
    stats = { mig: 3, agi: 1, int: 0, cha: -2 }
    expect(change(abilities: stats.merge(agi: 0), starting_rolls: rolls)).to have_key(:errors)
    expect(change(abilities: stats, starting_rolls: rolls)).to have_key(:result)
    expect(pc.reload.data.attribute_points).to eq 0
  end

  it 'checks skill and trade caps without stacking expertise', :aggregate_failures do
    expect(change(skill_levels: { stealth: 2 })).to have_key(:errors)
    expect(change(skill_levels: { stealth: 2 }, skill_expertise: ['stealth'])).to have_key(:result)
    expect(change(skill_levels: { stealth: 2 }, skill_expertise: [])).to have_key(:errors)
    expect(change(trade_levels: { arcana: 2 })).to have_key(:errors)
    pc.data.level = 15
    pc.save!
    expect(change(trade_levels: { arcana: 4 })).to have_key(:result)
    expect(change(trade_levels: { arcana: 5 })).to have_key(:errors)
    pc.data.level = 20
    pc.save!
    expect(change(trade_levels: { arcana: 5 })).to have_key(:result)
    expect(change(skill_levels: { stealth: 6 })).to have_key(:errors)
  end
end
