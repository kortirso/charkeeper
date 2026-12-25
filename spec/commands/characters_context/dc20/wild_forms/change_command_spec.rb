# frozen_string_literal: true

describe CharactersContext::Dc20::WildForms::ChangeCommand do
  let(:pc) { Dc20::Character.find(create(:dc20_character).id) }
  let(:create_form) { CharactersContext::Dc20::WildForms::CreateCommand.new }
  let(:update) { CharactersContext::Dc20::UpdateCommand.new }
  let(:bear) { create_form.call(parent: pc, name: 'Bear', additional_mana: 1).fetch(:result) }
  let(:owl) { create_form.call(parent: pc, name: 'Owl').fetch(:result) }

  before do
    pc.update!(data: { main_class: 'druid', level: 5, mana_points: { current: 6 }, health: { current: 6, temp: 0 } })
  end

  it 'validates the requested operation before changing either record', :aggregate_failures do
    command = described_class.new
    expect(command.call(character: pc)).to include(:errors, :errors_list)
    expect(command.call(character: pc, wild_form: bear.id, health: { current: 1, temp: 0 })).to include(:errors, :errors_list)
    expect(command.call(character: pc, wild_form: pc.id)).to include(:errors, :errors_list)
    expect(pc.reload.data.wild_form).to be_nil
    expect(bear.reload.data.available).to be false
  end

  it 'keeps skill and save points unchanged when switching forms', :aggregate_failures do
    pc.update!(data: pc.data.attributes.merge('skill_points' => 1, 'abilities' => { mig: 2, agi: -2, int: 2, cha: 2 }))
    [bear.id, owl.id, nil].each do |id|
      expect(update.call(character: pc, wild_form: id)).to have_key(:result)
      expect(pc.reload.data.skill_points).to eq 1
      expect(pc.decorator.save_points).to eq 4
    end
  end

  it 'allows positive traits across branches and grants Natural Weapons without charging for them', :aggregate_failures do
    create(:dc20_ancestry_feat, :multi_attack)
    create(:dc20_ancestry_feat, :ink_spray)
    create(:dc20_ancestry_feat, slug: 'sonar', origin_value: 'finborn')
    create(:dc20_ancestry_feat, slug: 'pack_tactics', origin_value: 'furborn')
    create(:dc20_ancestry_feat, slug: 'nimble', origin_value: 'elf')
    create(:dc20_ancestry_feat, slug: 'short_legged', origin_value: 'furborn', cost: -1)
    create(:dc20_ancestry_feat, slug: 'keen_sense', origin_value: 'furborn')
    form = create_form.call(parent: pc, name: 'Hybrid', ancestry_features: { sonar: 1, pack_tactics: 1 }).fetch(:result)
    expect(form.reload.data.ancestry_features).to eq('natural_weapon' => 1, 'sonar' => 1, 'pack_tactics' => 1)
    [{ short_legged: 1 }, { nimble: 1 }, { sonar: 2 }, { ink_spray: 1, pack_tactics: 1 }, { keen_sense: -1 }].each do |traits|
      expect(create_form.call(parent: pc, name: 'Invalid', ancestry_features: traits)).to have_key(:errors)
    end
    expect(create_form.call(parent: pc, name: 'Valid', ancestry_features: { multi_attack: 1 })).to have_key(:result)
  end

  it 'keeps Skillful ranks temporary and respects both mastery limits', :aggregate_failures do
    create(:dc20_wild_trait, slug: 'skillful')
    options = { parent: pc, name: 'Cat', ancestry_features: { skillful: 2 } }
    expect(create_form.call(**options, skill_choices: %w[stealth expertise insight awareness])).to have_key(:errors)
    expect(create_form.call(**options, skill_choices: %w[stealth expertise])).to have_key(:errors)
    form = create_form.call(**options, skill_choices: %w[stealth expertise stealth athletics]).fetch(:result)
    pc.data.skill_levels = { 'stealth' => 1, 'athletics' => 2 }
    pc.save!
    update.call(character: pc, wild_form: form.id)
    skills = pc.reload.decorator.skills.index_by { |item| item[:slug] }
    expect(skills['stealth']).to include(level: 1, temporary_rank: 2)
    expect(skills['athletics']).to include(level: 2, temporary_rank: 0)
    command = CharactersContext::Dc20::WildForms::UpdateCommand.new
    expect(command.call(wild_form: form, skill_choices: %w[stealth expertise stealth survival])).to have_key(:errors)
    update.call(character: pc, wild_form: nil)
    expect(pc.reload.decorator.skills.pluck(:temporary_rank)).to all(eq(0))
  end

  it 'keeps poison separate from piercing and saves the weapon style for each form', :aggregate_failures do
    create(:dc20_ancestry_feat, :natural_weapon)
    update.call(character: pc, wild_form: owl.id)
    weapon = owl.feats.joins(:feat).find_by!(feats: { slug: 'natural_weapon' })
    change = CharactersContext::ChangeFeatCommand.new
    expect(change.call(character_feat: weapon, value: 'axe_fire')).to have_key(:errors)
    expect(change.call(character_feat: weapon, value: 'axe_poison')).to have_key(:result)
    attack = pc.reload.decorator.attacks.first
    expect(attack[:damage_types]).to eq %w[poison]
    expect(attack[:tags].keys).to contain_exactly('poison', 'Axe', 'Impact')
    update.call(character: pc, wild_form: bear.id)
    expect(pc.reload.decorator.attacks.first[:damage_types]).to eq %w[p]
  end

  it 'reverts on unconsciousness without losing the available form', :aggregate_failures do
    update.call(character: pc, wild_form: owl.id)
    update.call(character: pc, conditions_v2: { unconscious: 1 })
    expect(pc.reload.data.wild_form).to be_nil
    expect(owl.reload.data.available).to be true
    expect(update.call(character: pc, wild_form: owl.id)).to have_key(:errors)
  end

  def create_rebirth_features
    create(:dc20_feat, slug: 'master_phoenix', origin: 'subclass', origin_value: 'phoenix', level: 10,
                       limit_refresh: 'long_rest')
    create(:dc20_ancestry_feat, :natural_weapon)
    create(:dc20_wild_trait, slug: 'healthy')
  end

  it 'uses Phoenix Rebirth once per long rest without spending MP or a discount', :aggregate_failures do
    pc.data.level = 9
    pc.save!
    create_rebirth_features
    params = { parent: pc, name: 'Fire', small: true, rebirth: true, ancestry_features: { healthy: 6 } }
    expect(create_form.call(**params)).to have_key(:errors)
    update.call(character: pc, level: 10, subclass: 'phoenix').fetch(:result)
    expect(create_form.call(**params, ancestry_features: { healthy: 7 })).to have_key(:errors)
    fire = create_form.call(**params).fetch(:result)
    expect(update.call(character: pc, wild_form: fire.id, reduced_cost: true)).to have_key(:result)
    expect(pc.reload.decorator.size).to eq 'small'
    expect(pc.decorator.health['current']).to eq 9
    expect(pc.data.mana_points['current']).to eq 6
    expect(pc.data.wild_form_discount_used).to be false
    weapon = fire.feats.joins(:feat).find_by!(feats: { slug: 'natural_weapon' })
    CharactersContext::ChangeFeatCommand.new.call(character_feat: weapon, value: 'axe_fire')
    expect(pc.reload.decorator.attacks.first[:damage_types]).to eq %w[fire]
    update.call(character: pc, health: { current: 0, temp: 0 })
    expect(update.call(character: pc, wild_form: fire.id)).to have_key(:errors)
    CharactersContext::Dc20::Rest::PerformCommand.new.call(character: pc, value: 'complete_long')
    expect(update.call(character: pc, wild_form: fire.id)).to have_key(:result)
  end

  it 'keeps retired traits on existing forms without offering them to new ones', :aggregate_failures do
    create(:dc20_wild_trait, slug: 'healthy')
    retired = create(:dc20_ancestry_feat, slug: 'natural_projectile', origin_value: 'finborn', info: { retired: true })
    expect(Dc20::Feat.wild_form_traits).not_to include(retired)
    expect(create_form.call(parent: pc, name: 'New', ancestry_features: { retired.slug => 1 })).to have_key(:errors)
    owl.feats.create!(feat: retired)
    owl.data.ancestry_features = owl.data.ancestry_features.merge(retired.slug => 1)
    owl.save!
    command = CharactersContext::Dc20::WildForms::UpdateCommand.new
    expect(command.call(wild_form: owl, ancestry_features: { healthy: 1 })).to have_key(:result)
    expect(owl.reload.data.ancestry_features).to include(retired.slug => 1, 'healthy' => 1)
    expect(owl.feats.exists?(feat: retired)).to be true
  end

  it 'applies the selected swim benefit and limits Keen Sense to the purchased ranks', :aggregate_failures do
    create(:dc20_ancestry_feat, slug: 'keen_sense', origin_value: 'finborn', choices: %w[sight hearing],
                                info: { price: 1, choice_per_rank: true })
    create(:dc20_ancestry_feat, slug: 'swim_speed', origin_value: 'finborn', choices: %w[duration underwater],
                                modifiers: { breath: { type: 'add', value: '3', requires_value: 'duration' } })
    traits = { swim_speed: 1, keen_sense: 1 }
    form = create_form.call(parent: pc, name: 'Otter', ancestry_features: traits).fetch(:result)
    update.call(character: pc, wild_form: form.id)
    links = form.feats.joins(:feat)
    swim = links.find_by!(feats: { slug: 'swim_speed' })
    keen = links.find_by!(feats: { slug: 'keen_sense' })
    change = CharactersContext::ChangeFeatCommand.new
    expect(change.call(character_feat: keen, value: %w[sight hearing])).to have_key(:errors)
    expect(change.call(character_feat: keen, value: %w[sight])).to have_key(:result)
    before = pc.reload.decorator.breath
    change.call(character_feat: swim, value: 'duration')
    expect(pc.reload.decorator.breath).to eq before + 3
    change.call(character_feat: swim, value: 'underwater')
    expect(pc.reload.decorator.breath).to eq before
  end

  it 'applies exhaustion only if overflow takes the true form to zero', :aggregate_failures do
    update.call(character: pc, wild_form: bear.id)
    update.call(character: pc, health: { current: 0, temp: 0 })
    expect(pc.reload.data.conditions_v2).to be_empty
    update.call(character: pc, wild_form: owl.id)
    update.call(character: pc, health: { current: -6, temp: 0 })
    expect(pc.reload.data.health['current']).to eq 0
    expect(pc.data.conditions_v2['exhaustion']).to eq 1
  end

  it 'uses the Doomed limit for healing in a wild form without rewriting its base HP', :aggregate_failures do
    update.call(character: pc, wild_form: bear.id)
    2.times { update.call(character: pc, conditions_v2: { doomed: 1, bleeding: 1 }) }
    expect(pc.reload.decorator.health).to include('current' => 3, 'max' => 3, 'bloodied' => 2)
    update.call(character: pc, healing: { amount: 3, bleeding: 1 })
    expect(pc.reload.data.health['current']).to eq 7
    expect(pc.data.conditions_v2).to eq('doomed' => 1)
    expect(bear.reload.data.health).to include('current' => 3, 'max' => 4)
    update.call(character: pc, wild_form: owl.id)
    expect(pc.reload.decorator.health).to include('current' => 2, 'max' => 2)
    update.call(character: pc, wild_form: bear.id)
    update.call(character: pc, conditions_v2: {})
    expect(pc.reload.decorator.health).to include('current' => 3, 'max' => 4)
  end

  it 'charges once, keeps separate HP and transfers excess healing and damage', :aggregate_failures do
    update.call(character: pc, wild_form: bear.id)
    expect(pc.reload.decorator.health.fetch('max')).to eq 4
    update.call(character: pc, health: { current: 1, temp: 0 })
    update.call(character: pc, wild_form: owl.id)
    expect(pc.reload.decorator.health.fetch('current')).to eq 3
    update.call(character: pc, wild_form: bear.id)
    expect(pc.reload.data.mana_points.fetch('current')).to eq 3
    expect(pc.decorator.health.fetch('current')).to eq 1
    update.call(character: pc, health: { current: 6, temp: 0 })
    expect(pc.reload.data.health.fetch('current')).to eq 8
    expect(bear.reload.data.health.fetch('current')).to eq 4
    update.call(character: pc, health: { current: -3, temp: 0 })
    expect(pc.reload.data.wild_form).to be_nil
    expect(pc.data.health.fetch('current')).to eq 5
    expect(bear.reload.data.available).to be false
  end

  it 'allows a ninth-level extra trait only when paying the reduced cost', :aggregate_failures do
    pc.data.level = 8
    pc.save!
    create(:dc20_wild_trait, slug: 'healthy')
    params = { parent: pc, name: 'Hawk', ancestry_features: { healthy: 3 } }
    expect(create_form.call(params)).to have_key(:errors)
    update.call(character: pc, level: 9).fetch(:result)
    hawk = create_form.call(params).fetch(:result)
    expect(hawk.data.requires_discount).to be true
    expect(update.call(character: pc, wild_form: hawk.id)).to have_key(:errors)
    update.call(character: pc, wild_form: hawk.id, reduced_cost: true)
    expect(pc.reload.decorator.health['current']).to eq 6
    expect(pc.data.wild_form_discount_used).to be true
    update.call(character: pc, wild_form: nil)
    expect(update.call(character: pc, wild_form: hawk.id)).to have_key(:result)
  end

  it 'lets a master druid take damage on the natural form without spending wild HP', :aggregate_failures do
    pc.data.level = 8
    pc.save!
    update.call(character: pc, wild_form: bear.id)
    expect(update.call(character: pc, true_form_damage: 2)).to have_key(:errors)
    update.call(character: pc, level: 9).fetch(:result)
    expect(update.call(character: pc, true_form_damage: 2)).to have_key(:result)
    expect(pc.reload.data.health['current']).to eq 4
    expect(pc.data.wild_form).to eq bear.id
    expect(pc.decorator.health['true_form_current']).to eq 4
    expect(bear.reload.data.health['current']).to eq 4
  end

  it 'clears bleeding for plant forms and blocks it only while transformed', :aggregate_failures do
    update.call(character: pc, subclass: 'rampant_growth', conditions_v2: { bleeding: 1, doomed: 1 })
    update.call(character: pc, wild_form: bear.id)
    expect(pc.reload.data.conditions_v2).to eq('doomed' => 1)
    update.call(character: pc, conditions_v2: { bleeding: 2 })
    expect(pc.reload.data.conditions_v2).to be_empty
    update.call(character: pc, wild_form: nil)
    update.call(character: pc, conditions_v2: { bleeding: 1 })
    expect(pc.reload.data.conditions_v2).to eq('bleeding' => 1)
  end

  it 'uses the level five discount once and expires available forms on rest', :aggregate_failures do
    update.call(character: pc, wild_form: bear.id, reduced_cost: true)
    expect(pc.reload.data.mana_points.fetch('current')).to eq 6
    expect(update.call(character: pc, wild_form: owl.id, reduced_cost: true)).to have_key(:errors)
    expect(pc.reload.data.wild_form).to eq bear.id
    CharactersContext::Dc20::Rest::PerformCommand.new.call(character: pc, value: 'complete_long')
    expect(pc.reload.data.wild_form).to be_nil
    expect(pc.data.wild_form_discount_used).to be false
    expect(bear.reload.data.available).to be false
  end
end
