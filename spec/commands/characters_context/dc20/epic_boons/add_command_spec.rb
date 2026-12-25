# frozen_string_literal: true

describe CharactersContext::Dc20::EpicBoons::AddCommand do
  let(:pc) { Dc20::Character.find(create(:dc20_character).id) }
  let(:update) { CharactersContext::Dc20::UpdateCommand.new }
  let(:command) { described_class.new }

  before do
    Dc20Catalog.rows('feats').select { |row| row['origin'] == 'epic_boon' }.each { |row| Dc20::Feat.create!(row) }
    pc.update!(data: { level: 10, main_class: 'bard', abilities: { mig: -2, agi: 1, int: 2, cha: 3 } })
  end

  def take(slug, **)
    boon = Dc20::Feat.epic_boons.find_by!(slug: slug)
    command.call(character: pc, boon_id: boon.id, **)
  end

  def advance(level)
    update.call(character: pc, level: level).fetch(:result)
  end

  it 'applies each Prestige row once, including negative Might, with no class growth', :aggregate_failures do
    expect(pc.decorator.max_health).to eq 14
    advance(11)
    expect(pc.decorator.max_health).to eq 14
    expect(pc.data).to have_attributes(path_points: 1, talent_points: 1)
    expect(take('warmaster')).to have_key(:errors)
    advance(15)
    expect(pc.data.talent_points).to eq 4
    expect(pc.data.epic_boon_points).to eq 1
    2.times { advance(20) }
    expect(pc.data.path_points).to eq 10
    expect(pc.data.epic_boon_points).to eq 2
    expect(pc.data.talent_points).to eq 8
    expect(pc.data.skill_points).to eq 12
    expect(pc.data.trade_points).to eq 7
    expect(pc.data.attribute_points).to eq 16
    expect(pc.decorator.max_health).to eq 23
    expect(pc.decorator.spells).to eq 9
    expect(pc.decorator.tier).to eq 5
    expect(pc.decorator.combat_mastery).to eq 10
    expect(update.call(character: pc, level: 21)).to have_key(:errors)
  end

  it 'checks level, options and remaining points under the character lock', :aggregate_failures do
    pc.data.epic_boon_points = 1
    pc.save!
    expect(take('archmage')).to have_key(:errors)
    pc.data.epic_boon_points = 0
    pc.save!
    advance(15)
    expect(take('archmage', option: 'attribute')).to have_key(:errors)
    expect(take('archmage')).to have_key(:result)
    expect(pc.decorator.mana_points['max']).to eq 26
    expect(pc.decorator.mana_spend_limit).to eq 9
    expect(pc.decorator.wild_form_limits['mana']).to eq 9
    expect(take('warmaster')).to have_key(:errors)
    advance(20)
    expect(take('archmage')).to have_key(:errors)
    expect(take('warmaster')).to have_key(:result)
    expect(pc.decorator.stamina_points['max']).to eq 2
    expect(pc.decorator.stamina_spend_limit).to eq 12
    expect(pc.feats.count).to eq 2
  end

  it 'grants both rewards each time Epic Talent is taken', :aggregate_failures do
    advance(20)
    expect(take('epic_talent')).to have_key(:errors)
    expect(take('epic_talent', option: 'unknown')).to have_key(:errors)
    %w[ancestry skill].each { |option| expect(take('epic_talent', option: option)).to have_key(:result) }
    expect(pc.reload.data.epic_boons.pluck('option')).to eq %w[ancestry skill]
    expect(pc.data.epic_boon_points).to eq 0
    expect(pc.data.remaining_talents).to eq 10
    expect(pc.data.ancestry_points).to eq 2
    expect(pc.data.skill_points).to eq 16
    expect(pc.feats.count).to eq 1
  end

  it 'raises the attribute cap with Epic Potential and applies Might twice', :aggregate_failures do
    advance(15)
    stats = pc.data.abilities.merge('mig' => 7)
    expect(update.call(character: pc, abilities: stats)).to have_key(:errors)
    take('epic_potential').fetch(:result)
    expect(pc.data.attribute_points).to eq 15
    expect(update.call(character: pc, abilities: stats)).to have_key(:result)
    expect(pc.decorator.max_health).to eq 36
    advance(20)
    expect(update.call(character: pc, abilities: stats.merge('mig' => 8))).to have_key(:result)
    expect(pc.decorator.modified_abilities['prime']).to eq 8
  end

  it 'applies resistances, saves, immunities and movement from the catalog', :aggregate_failures do
    advance(20)
    take('transcendent').fetch(:result)
    take('sea_lord').fetch(:result)
    sheet = pc.decorator
    expect(sheet.attribute_saves['agi']).to eq 13
    expect(sheet.death_save_bonus).to eq 2
    expect(sheet.speeds['swim']).to eq 10
    expect(sheet.damages.keys).to contain_exactly('psychic', 'radiant', 'umbral', 'bludge', 'cold')
    expect(update.call(character: pc, conditions_v2: { doomed: 1 })).to have_key(:errors)
    expect(pc.reload.data.conditions_v2).to be_empty
  end

  it 'loads all 16 boons and supports triggered resistances', :aggregate_failures do
    expect(Dc20::Feat.epic_boons.count).to eq 16
    advance(20)
    take('ghost_walk').fetch(:result)
    take('perfect_senses').fetch(:result)
    expect(pc.decorator.visions['true']).to eq 10
    expect(pc.decorator.damages).to be_empty
    pc.feats.joins(:feat).find_by!(feats: { slug: 'ghost_walk' }).update!(active: true)
    expect(pc.reload.decorator.damages.keys).to contain_exactly('bludge', 'pierce', 'slash')
  end
end
