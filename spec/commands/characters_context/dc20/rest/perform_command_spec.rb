# frozen_string_literal: true

describe CharactersContext::Dc20::Rest::PerformCommand do
  let(:character) { Dc20::Character.find(create(:dc20_character).id) }
  let(:command) { described_class.new }

  before do
    character.update!(data: {
      main_class: 'barbarian', level: 7, abilities: { mig: 1, agi: 1, int: 1, cha: 1 },
      paths: { martial: 0, spellcaster: 1 }, conditions_v2: { doomed: 2, bleeding: 1 }
    })
  end

  it 'regenerates half the maximum rounded up at turn end and respects the maximum', :aggregate_failures do
    command.call(character: character, value: 'turn')
    expect(character.reload.data.stamina_points['current']).to eq 3
    command.call(character: character, value: 'turn')
    expect(character.reload.data.stamina_points['current']).to eq 5
    expect(character.data.mana_points['current']).to eq 0
  end

  %w[combat short].each do |rest|
    it "recovers stamina but not mana after #{rest}", :aggregate_failures do
      command.call(character: character, value: rest)
      expect(character.reload.data.stamina_points['current']).to eq 5
      expect(character.data.mana_points['current']).to eq 0
      expect(character.data.conditions_v2['doomed']).to eq 2
    end
  end

  it 'uses the current feature rules even on sheets with old refresh periods', :aggregate_failures do
    features = %w[turn combat short_rest one_at_short_rest long_rest].map do |period|
      feat = Dc20::Feat.create!(slug: period, origin: 'class', kind: 'static', limit_refresh: period)
      character.feats.create!(feat: feat, used_count: 2, limit_refresh: nil)
    end
    command.call(character: character, value: 'quick')
    expect(features.map { |feature| feature.reload.used_count }).to eq [2, 2, 2, 2, 2]
    command.call(character: character, value: 'short')
    expect(features.map { |feature| feature.reload.used_count }).to eq [0, 0, 0, 1, 2]
    command.call(character: character, value: 'complete_long')
    expect(features.map { |feature| feature.reload.used_count }).to eq [0, 0, 0, 0, 0]
  end

  it 'uses each inactive four-hour period once and removes temporary HP on completion', :aggregate_failures do
    character.data.health = { 'current' => 8, 'temp' => 3 }
    character.data.conditions_v2 = { 'exhaustion' => 3 }
    character.save!
    command.call(character: character, value: 'half_long', options: { inactive_periods: 1 })
    expect(character.reload.data.conditions_v2['exhaustion']).to eq 2
    expect(character.data.health['temp']).to eq 3
    expect(command.call(character: character, value: 'complete_long', options: { inactive_periods: 2 })).to have_key(:errors)
    command.call(character: character, value: 'complete_long', options: { inactive_periods: 1 })
    expect(character.reload.data.conditions_v2['exhaustion']).to eq 1
    expect(character.data.health['temp']).to eq 0
    expect(character.data.first_rest_inactive).to be_nil
  end

  it 'increases the Might save DC only on a failed active long rest and resets it on full rest', :aggregate_failures do
    failed = { inactive_periods: 0, might_save_failed: true }
    command.call(character: character, value: 'complete_long', options: failed)
    expect(character.reload.data.conditions_v2['exhaustion']).to eq 1
    expect(character.data.exhaustion_dc).to eq 15
    command.call(character: character, value: 'complete_long', options: { inactive_periods: 2 })
    expect(character.reload.data.conditions_v2).not_to have_key('exhaustion')
    expect(character.data.exhaustion_dc).to eq 15
    command.call(character: character, value: 'full')
    expect(character.reload.data.exhaustion_dc).to eq 10
  end

  it 'removes exhaustion on a full rest' do
    character.data.conditions_v2 = { 'exhaustion' => 2, 'doomed' => 1 }
    character.save!
    command.call(character: character, value: 'full')
    expect(character.reload.data.conditions_v2).to be_empty
  end

  it 'limits healing to available rest points, reduced by Doomed', :aggregate_failures do
    character.data.rest_points = { 'current' => 4 }
    character.save!
    command.call(character: character, value: 'quick', options: { spend_rest_points: 10 })
    expect(character.reload.data.health['current']).to eq 3
    expect(character.data.rest_points['current']).to eq 0
  end

  it 'clears Doomed before restoring resources on a complete long rest', :aggregate_failures do
    command.call(character: character, value: 'complete_long')
    expect(character.reload.data.conditions_v2).to eq('bleeding' => 1)
    expect(character.data.rest_points['current']).to eq 19
    expect(character.data.mana_points['current']).to eq 3
    expect(character.data.stamina_points['current']).to eq 5
  end
end
