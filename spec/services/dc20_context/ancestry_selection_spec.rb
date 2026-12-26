# frozen_string_literal: true

describe Dc20Context::AncestrySelection do
  let(:create_command) { CharactersContext::Dc20::CreateCommand.new }
  let(:update_command) { CharactersContext::Dc20::UpdateCommand.new }
  let(:params) { { user: create(:user), name: 'Bea', main_class: 'druid' } }

  def trait_for(ancestry, slug, price=1, **attributes)
    create(:dc20_ancestry_feat, origin_value: ancestry, slug: slug, cost: price, **attributes)
  end

  it 'gives every standard ancestry exactly five points of traits', :aggregate_failures do
    double_cost = %w[attribute_increase human_resilient nimble stone_blood halfling_endurance rapid_analysis
                     brutal_strikes draconic_protection giant_resolve healing_touch intimidating_presence]
    CharactersContext::Dc20::CreateCommand::ANCESTRY_FEATS.each do |ancestry, feats|
      feats.each { |slug| trait_for(ancestry, slug, double_cost.include?(slug) ? 2 : 1) }
      selection = described_class.new({ ancestry => feats })
      expect(selection).to be_valid, ancestry
      expect(selection.remaining).to eq 0
    end
  end

  it 'grants Human benefits once including repeated skill increases', :aggregate_failures do
    trait_for('human', 'attribute_increase', 2)
    trait_for('human', 'human_resilient', 2)
    trait_for('human', 'skill_increase', info: { price: 1, multiple: true })
    pc = create_command.call(**params, default_ancestry: 'human').fetch(:result)
    expect(pc.data.skill_points).to eq 6
    expect(pc.data.attribute_points).to eq 13
    selection = { human: %w[attribute_increase skill_increase skill_increase skill_increase] }
    2.times { update_command.call(character: pc, ancestry_feats: selection) }
    expect(pc.reload.data.skill_points).to eq 10
    expect(pc.data.ancestry_features.fetch('skill_increase')).to eq 3
  end

  it 'keeps the branch for shared traits and computes additional points on the server', :aggregate_failures do
    create(:dc20_ancestry_feat, :natural_weapon)
    create(:dc20_ancestry_feat, :multi_attack)
    create(:dc20_ancestry_feat, :ink_spray)
    trait_for('elf', 'peerless_sight')
    feats = { finborn: %w[natural_weapon multi_attack ink_spray] }
    pc = create_command.call(**params, ancestry_feats: feats).fetch(:result)
    expect(pc.reload.data.ancestries).to eq %w[finborn]
    expect(described_class.saved(pc)).to eq feats.stringify_keys
    expect(pc.decorator.attacks.last[:natural_weapon]).to be true
    pc.data.level = 4
    pc.save!
    update_command.call(character: pc, level: 5).fetch(:result)
    result = update_command.call(character: pc, ancestry_feats: feats.merge(elf: %w[peerless_sight]), ancestry_points: 99)
    expect(result).to have_key(:result)
    expect(pc.reload.data.ancestry_points).to eq 1
    expect(pc.data.ancestries).to eq %w[finborn elf]
  end

  def create_branch_traits
    create(:dc20_ancestry_feat, :multi_attack)
    create(:dc20_ancestry_feat, :ink_spray)
    trait_for('elf', 'nimble', 2)
    trait_for('elf', 'peerless_sight')
    trait_for('elf', 'speed_increase', title: { en: 'Quick' })
    trait_for('human', 'attribute_increase', 2)
    trait_for('finborn', 'sonar')
    trait_for('furborn', 'charge', info: { price: 2, ancestries: %w[featherborn] })
    trait_for('furborn', 'keen_sense')
    trait_for('furborn', 'beast_quick', title: { en: 'Quick' })
    trait_for('furborn', 'capable_limb', info: { price: 2, requires: 'extra_limb' })
    trait_for('featherborn', 'beast_defense_decrease', -2)
    trait_for('featherborn', 'winged_arms', -1)
    %w[beastborn_glide_speed limited_flight full_flight].each { |slug| trait_for('featherborn', slug, 2) }
  end

  it 'rejects invalid budgets, branches, missing prerequisites and duplicate named traits', :aggregate_failures do
    create_branch_traits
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
    trait_for('elf', 'nimble', 2)
    names = %w[arcana history иллюстрация]
    trait_for('elf', 'elf_trade_expertise', modifiers: { trade_expertise_names: { type: 'flat_concat', value: names } })
    %w[peerless_sight speed_increase].each { |slug| trait_for('elf', slug) }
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
    trait_for('giantborn', 'giant_resolve', 2)
    %w[unstoppable giantborn_tough mighty_hurl].each { |slug| trait_for('giantborn', slug) }
    trait_for('giantborn', 'giant_willpower', bonuses: { 'save_advantages.cha' => 1 })
    trait_for('giantborn', 'clumsiness', -1, bonuses: { 'save_advantages.agi' => -1 })
    traits = %w[giant_resolve unstoppable giantborn_tough giant_willpower mighty_hurl]
    selection = { giantborn: traits + ['clumsiness'] }
    pc = create_command.call(**params, ancestry_feats: selection).fetch(:result)
    expect(pc.decorator.save_advantages).to include('agi' => -1, 'cha' => 1)
    expect(update_command.call(character: pc, ancestry_feats: selection)).to have_key(:result)
    pc.data.level = 4
    pc.save!
    update_command.call(character: pc, level: 5).fetch(:result)
    update_command.call(character: pc, ancestry_feats: { giantborn: traits })
    expect(pc.reload.data.ancestry_points).to eq 1
    expect(update_command.call(character: pc, ancestry_feats: selection)).to have_key(:errors)
    expect(pc.reload.decorator.save_advantages['agi']).to eq 0
  end

  it 'combines the fiendish origin choice with penalties to healing', :aggregate_failures do
    create(:dc20_feat, origin: 'base_ancestry', origin_value: 'fiendborn', slug: 'fiendborn_origin', choices: %w[fire])
    trait_for('fiendborn', 'intimidating_presence', 2)
    trait_for('fiendborn', 'fiendborn_darkvision', bonuses: { 'visions.dark' => 10 })
    trait_for('fiendborn', 'superior_darkvision', bonuses: { 'visions.dark' => 10 })
    trait_for('fiendborn', 'divine_dampening', -2, bonuses: { 'health.healing_penalty' => 1 })
    %w[fiendish_resistance infernal_constitution fiendborn_mana_increase].each { |slug| trait_for('fiendborn', slug) }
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
    trait_for('human', 'human_resilient', 2, bonuses: { bloodied_save_advantage: 1 })
    pc = create_command.call(**params, default_ancestry: 'human').fetch(:result)
    threshold = pc.decorator.health.fetch('bloodied')
    update_command.call(character: pc, health: { current: threshold, temp: 0 })
    expect(pc.reload.decorator.save_advantages).to eq('mig' => 1, 'agi' => 1, 'int' => 1, 'cha' => 1)
    update_command.call(character: pc, healing: { amount: 1 })
    expect(pc.reload.decorator.save_advantages.values).to all(eq(0))
  end

  it 'preserves retired choices on old sheets without allowing new copies', :aggregate_failures do
    %w[frail plant_knowledge].each { |slug| trait_for('elf', slug, info: { price: 1, retired: true }) }
    trait_for('elf', 'nimble', 2)
    trait_for('elf', 'elf_climb_speed')
    trait_for('elf', 'speed_increase')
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
    trait = trait_for('beastborn', 'keen_sense', info: { price: 1, multiple: true, ancestries: ['chitinborn'] })
    pc.feats.create!(feat: trait)
    update_command.call(character: pc, ancestry_feats: { chitinborn: %w[keen_sense keen_sense] })
    expect(described_class.saved(pc.reload)).to eq('chitinborn' => %w[keen_sense keen_sense])
  end
end
