# frozen_string_literal: true

describe CharactersContext::Dc20::EpicBoons::AddCommand do
  let(:pc) { Dc20::Character.find(create(:dc20_character).id) }
  let(:update) { CharactersContext::Dc20::UpdateCommand.new }
  let(:command) { described_class.new }
  let(:boons) { Hash.new { |hash, slug| hash[slug] = create(:dc20_boon, slug) } }

  def prepare_bard(level, **points)
    pc.update!(data: { level: level, main_class: 'bard', abilities: { mig: -2, agi: 1, int: 2, cha: 3 }, **points })
  end

  def take(slug, **)
    command.call(character: pc, boon_id: boons[slug].id, **)
  end

  it 'grants the first Prestige rewards and applies negative Might to health', :aggregate_failures do
    prepare_bard(10)
    expect(pc.decorator.max_health).to eq 14
    update.call(character: pc, level: 11).fetch(:result)
    expect(pc.decorator.max_health).to eq 14
    expect(pc.data).to have_attributes(path_points: 1, talent_points: 1, skill_points: 5)
    expect(take(:warmaster)).to have_key(:errors)
  end

  it 'grants the last Prestige rewards once and stops at level 20', :aggregate_failures do
    prepare_bard(19, epic_boon_points: 1)
    2.times { update.call(character: pc, level: 20).fetch(:result) }
    expect(pc.data).to have_attributes(path_points: 1, epic_boon_points: 2, talent_points: 0, skill_points: 6,
                                       trade_points: 4, attribute_points: 13)
    expect(pc.decorator.max_health).to eq 23
    expect(pc.decorator.spells).to eq 9
    expect(pc.decorator.tier).to eq 5
    expect(pc.decorator.combat_mastery).to eq 10
    expect(update.call(character: pc, level: 21)).to have_key(:errors)
  end

  it 'checks level, options and remaining points under the character lock', :aggregate_failures do
    prepare_bard(14, epic_boon_points: 1)
    expect(take(:archmage)).to have_key(:errors)
    pc.data.epic_boon_points = 0
    pc.save!
    update.call(character: pc, level: 15).fetch(:result)
    expect(take(:archmage, option: 'attribute')).to have_key(:errors)
    expect(take(:archmage)).to have_key(:result)
    expect(pc.decorator.mana_points['max']).to eq 26
    expect(pc.decorator.mana_spend_limit).to eq 9
    expect(pc.decorator.wild_form_limits['mana']).to eq 9
    expect(take(:warmaster)).to have_key(:errors)
    pc.data.level = 19
    pc.save!
    update.call(character: pc, level: 20).fetch(:result)
    expect(take(:archmage)).to have_key(:errors)
    expect(take(:warmaster)).to have_key(:result)
    expect(pc.decorator.stamina_points['max']).to eq 2
    expect(pc.decorator.stamina_spend_limit).to eq 12
    expect(pc.feats.count).to eq 2
  end

  it 'grants both rewards each time Epic Talent is taken', :aggregate_failures do
    prepare_bard(20, epic_boon_points: 2)
    expect(take(:epic_talent)).to have_key(:errors)
    expect(take(:epic_talent, option: 'unknown')).to have_key(:errors)
    %w[ancestry skill].each { |option| expect(take(:epic_talent, option: option)).to have_key(:result) }
    expect(pc.reload.data.epic_boons.pluck('option')).to eq %w[ancestry skill]
    expect(pc.data.epic_boon_points).to eq 0
    expect(pc.decorator(simple: true).remaining_talents).to eq 2
    expect(pc.data.ancestry_points).to eq 2
    expect(pc.data.skill_points).to eq 8
    expect(pc.feats.count).to eq 1
  end

  it 'raises the recommended maximum with Epic Potential and applies Might twice', :aggregate_failures do
    prepare_bard(15, epic_boon_points: 1)
    stats = pc.data.abilities.merge('mig' => 7)
    expect(pc.decorator(simple: true).attribute_limit).to eq 6
    take(:epic_potential).fetch(:result)
    expect(pc.decorator(simple: true).attribute_limit).to eq 7
    expect(pc.data.attribute_points).to eq 13
    expect(update.call(character: pc, abilities: stats)).to have_key(:result)
    expect(pc.decorator.max_health).to eq 36
    pc.data.level = 19
    pc.save!
    update.call(character: pc, level: 20).fetch(:result)
    expect(update.call(character: pc, abilities: stats.merge('mig' => 8))).to have_key(:result)
    expect(pc.decorator.modified_abilities['prime']).to eq 8
  end

  it 'applies resistances, saves, immunities and movement from selected boons', :aggregate_failures do
    prepare_bard(20, epic_boon_points: 2)
    take(:transcendent).fetch(:result)
    take(:sea_lord).fetch(:result)
    sheet = pc.decorator
    expect(sheet.attribute_saves['agi']).to eq 13
    expect(sheet.death_save_bonus).to eq 2
    expect(sheet.speeds['swim']).to eq 10
    expect(sheet.damages.keys).to contain_exactly('psychic', 'radiant', 'umbral', 'bludge', 'cold')
    expect(update.call(character: pc, conditions_v2: { doomed: 1 })).to have_key(:errors)
    expect(pc.reload.data.conditions_v2).to be_empty
  end

  it 'applies triggered resistances only while a boon is active', :aggregate_failures do
    prepare_bard(20, epic_boon_points: 2)
    take(:ghost_walk).fetch(:result)
    take(:perfect_senses).fetch(:result)
    expect(pc.decorator.visions['true']).to eq 10
    expect(pc.decorator.damages).to be_empty
    pc.feats.joins(:feat).find_by!(feats: { slug: 'ghost_walk' }).update!(active: true)
    expect(pc.reload.decorator.damages.keys).to contain_exactly('bludge', 'pierce', 'slash')
  end
end
