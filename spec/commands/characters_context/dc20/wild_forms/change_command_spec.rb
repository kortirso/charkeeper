# frozen_string_literal: true

describe CharactersContext::Dc20::WildForms::ChangeCommand do
  let(:pc) { Dc20::Character.find(create(:dc20_character).id) }
  let(:create_form) { CharactersContext::Dc20::WildForms::CreateCommand.new }
  let(:update) { CharactersContext::Dc20::UpdateCommand.new }
  let(:bear) { create_form.call(parent: pc, name: 'Bear', additional_mana: 1).fetch(:result) }
  let(:owl) { create_form.call(parent: pc, name: 'Owl').fetch(:result) }

  before do
    pc.update!(data: { main_class: 'druid', level: 5, mana_points: { current: 6 }, health: { current: 6, temp: 0 } })
    Dc20Catalog.load_feats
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
    form = create_form.call(parent: pc, name: 'Hybrid', ancestry_features: { sonar: 1, pack_tactics: 1 }).fetch(:result)
    expect(form.reload.data.ancestry_features).to eq('natural_weapon' => 1, 'sonar' => 1, 'pack_tactics' => 1)
    [{ short_legged: 1 }, { nimble: 1 }, { sonar: 2 }, { ink_spray: 1, pack_tactics: 1 }, { keen_sense: -1 }].each do |traits|
      expect(create_form.call(parent: pc, name: 'Invalid', ancestry_features: traits)).to have_key(:errors)
    end
    expect(create_form.call(parent: pc, name: 'Valid', ancestry_features: { multi_attack: 1 })).to have_key(:result)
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
