# frozen_string_literal: true

describe Dc20::AncestrySelection do
  let(:create_command) { CharactersContext::Dc20::CreateCommand.new }
  let(:update_command) { CharactersContext::Dc20::UpdateCommand.new }
  let(:params) { { user: create(:user), name: 'Bea', main_class: 'druid' } }

  before { Dc20Catalog.load_feats }

  it 'gives every standard ancestry exactly five points of traits', :aggregate_failures do
    CharactersContext::Dc20::CreateCommand::ANCESTRY_FEATS.each do |ancestry, feats|
      selection = described_class.new({ ancestry => feats })
      expect(selection).to be_valid, ancestry
      expect(selection.remaining).to eq 0
    end
  end

  it 'grants Human benefits once including repeated skill increases', :aggregate_failures do
    pc = create_command.call(**params, default_ancestry: 'human').fetch(:result)
    expect(pc.data.skill_points).to eq 6
    expect(pc.data.attribute_points).to eq 13
    selection = { human: %w[attribute_increase skill_increase skill_increase skill_increase] }
    2.times { update_command.call(character: pc, ancestry_feats: selection) }
    expect(pc.reload.data.skill_points).to eq 10
    expect(pc.data.ancestry_features.fetch('skill_increase')).to eq 3
  end

  it 'keeps the branch for shared traits and computes additional points on the server', :aggregate_failures do
    feats = { finborn: %w[natural_weapon multi_attack ink_spray] }
    pc = create_command.call(**params, ancestry_feats: feats).fetch(:result)
    expect(pc.reload.data.ancestries).to eq %w[finborn]
    expect(described_class.saved(pc)).to eq feats.stringify_keys
    expect(pc.decorator.attacks.last[:natural_weapon]).to be true
    update_command.call(character: pc, level: 5)
    result = update_command.call(character: pc, ancestry_feats: feats.merge(elf: %w[peerless_sight]), ancestry_points: 99)
    expect(result).to have_key(:result)
    expect(pc.reload.data.ancestry_points).to eq 1
    expect(pc.data.ancestries).to eq %w[finborn elf]
  end

  it 'rejects invalid budgets, branches, missing prerequisites and duplicate named traits', :aggregate_failures do
    [
      {}, { elf: %w[nimble] }, { elf: %w[nimble nimble peerless_sight] },
      { furborn: %w[ink_spray charge keen_sense] }, { finborn: %w[multi_attack ink_spray sonar] },
      { furborn: %w[charge capable_limb keen_sense] },
      { elf: %w[nimble], human: %w[attribute_increase], finborn: %w[sonar] },
      { elf: %w[nimble speed_increase], furborn: %w[beast_quick keen_sense] },
      { featherborn: %w[beast_defense_decrease winged_arms beastborn_glide_speed limited_flight full_flight charge] }
    ].each do |feats|
      expect(create_command.call(**params, ancestry_feats: feats)).to have_key(:errors), feats.inspect
    end
    expect(Dc20::Character.count).to eq 0
  end

  it 'grants trade points once and raises only the corresponding mastery limits', :aggregate_failures do
    selection = { elf: %w[nimble peerless_sight speed_increase elf_trade_expertise] }
    pc = create_command.call(**params, ancestry_feats: selection).fetch(:result)
    expect(pc.data.trade_points).to eq 6
    update_command.call(character: pc, ancestry_feats: selection, trade_knowledge: { 'Иллюстрация' => 'int', 'Mine' => 'mig' })
    expect(pc.reload.data.trade_points).to eq 6
    trained = pc.decorator.trades.select { |trade| trade[:class_expertise] }
    expect(trained.pluck(:slug)).to contain_exactly('arcana', 'history', 'Иллюстрация')
    update_command.call(character: pc, ancestry_feats: { elf: %w[nimble peerless_sight speed_increase] })
    expect(pc.reload.data.trade_points).to eq 3
  end

  it 'allows paying off a negative trait but refuses to add one after creation', :aggregate_failures do
    traits = %w[giant_resolve unstoppable giantborn_tough giant_willpower mighty_hurl]
    selection = { giantborn: traits + ['clumsiness'] }
    pc = create_command.call(**params, ancestry_feats: selection).fetch(:result)
    expect(pc.decorator.save_advantages).to include('agi' => -1, 'cha' => 1)
    expect(update_command.call(character: pc, ancestry_feats: selection)).to have_key(:result)
    update_command.call(character: pc, level: 5)
    update_command.call(character: pc, ancestry_feats: { giantborn: traits })
    expect(pc.reload.data.ancestry_points).to eq 1
    expect(update_command.call(character: pc, ancestry_feats: selection)).to have_key(:errors)
    expect(pc.reload.decorator.save_advantages['agi']).to eq 0
  end

  it 'combines the fiendish origin choice with penalties to healing', :aggregate_failures do
    traits = %w[intimidating_presence fiendborn_darkvision fiendish_resistance infernal_constitution
                divine_dampening superior_darkvision fiendborn_mana_increase]
    pc = create_command.call(**params, ancestry_feats: { fiendborn: traits }).fetch(:result)
    expect(update_command.call(character: pc, selected_features: { fiendborn_origin: 'radiant' })).to have_key(:errors)
    update_command.call(character: pc, selected_features: { fiendborn_origin: 'fire' })
    expect(pc.reload.decorator.damages.dig('fire', :multi)).to eq 1
    expect(pc.decorator.visions['dark']).to eq 20
    update_command.call(character: pc, health: { current: 1, temp: 0 })
    update_command.call(character: pc, healing: { amount: 2 })
    expect(pc.reload.data.health).to eq('current' => 2, 'temp' => 0)
  end

  it 'grants Resilient at the bloodied threshold and excludes death saves', :aggregate_failures do
    pc = create_command.call(**params, default_ancestry: 'human').fetch(:result)
    threshold = pc.decorator.health.fetch('bloodied')
    update_command.call(character: pc, health: { current: threshold, temp: 0 })
    expect(pc.reload.decorator.save_advantages).to eq('mig' => 1, 'agi' => 1, 'int' => 1, 'cha' => 1)
    update_command.call(character: pc, healing: { amount: 1 })
    expect(pc.reload.decorator.save_advantages.values).to all(eq(0))
  end

  it 'preserves retired choices on old sheets without allowing new copies', :aggregate_failures do
    pc = Dc20::Character.find(create(:dc20_character).id)
    saved = { 'elf' => %w[frail plant_knowledge nimble] }
    pc.update!(data: pc.data.attributes.merge('ancestry_feats' => saved))
    expect(described_class.new(saved, character: pc)).to be_valid
    expect(described_class.new({ elf: %w[frail frail nimble] }, character: pc)).not_to be_valid
    expect(described_class.new({ elf: %w[frail nimble elf_climb_speed speed_increase] })).not_to be_valid
  end

  it 'allows a compatible branch for an older Beastborn without losing a selection' do
    pc = Dc20::Character.find(create(:dc20_character).id)
    pc.data.ancestries = %w[beastborn]
    pc.data.ancestry_features = { 'keen_sense' => 2 }
    pc.save!
    pc.feats.create!(feat: Dc20::Feat.find_by!(slug: 'keen_sense'))
    update_command.call(character: pc, ancestry_feats: { chitinborn: %w[keen_sense keen_sense] })
    expect(described_class.saved(pc.reload)).to eq('chitinborn' => %w[keen_sense keen_sense])
  end
end
