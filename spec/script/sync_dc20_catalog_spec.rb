# frozen_string_literal: true

require_relative '../../script/sync_dc20_catalog'

describe SyncDc20Catalog do
  subject(:sync) { described_class.new }

  let(:buckler) { Dc20::Item.find_by!(slug: 'buckler', user_id: nil) }

  before { Dc20Catalog.load_existing }

  it 'previews by default, updates in place and leaves user items alone', :aggregate_failures do
    custom = Dc20::Item.create!(kind: 'shield', slug: 'buckler', user: create(:user))
    expect(sync.call).to include({ slug: 'buckler', action: :update }, { slug: 'grit', action: :create })
    expect(Dc20::Feat.exists?(slug: 'grit')).to be false
    expect(buckler.reload.info).to be_empty
    expect(Dc20::Item.where(kind: 'shield').count).to eq 6

    sync.call(apply: true)
    expect(sync.call(apply: true)).to be_empty
    expect(custom.reload.info).to be_empty
    expect(buckler.reload.info).to eq('type' => 'shield', 'features' => [])
    expect(buckler.modifiers.dig('pd_base', 'value')).to eq 2
    expect(Dc20::Item.find_by!(slug: 'crescent_shield').info['features']).to eq %w[Grasp]
    expect(Dc20::Item.find_by!(slug: 'tower_shield').modifiers.keys).to eq %w[ad_base]
  end

  it 'creates the epic boons once, independently of other origins with the same title', :aggregate_failures do
    original = Dc20::Feat.find_by!(slug: 'unbreakable')
    sync.call(apply: true)
    expect(Dc20::Feat.epic_boons.count).to eq 16
    expect(Dc20::Feat.epic_boons.find_by!(slug: 'epic_unbreakable').id).not_to eq original.id
    expect(Dc20::Feat.epic_boons.find_by!(slug: 'epic_talent').options.keys).to contain_exactly('attribute', 'ancestry', 'skill')
    expect(sync.call).to be_empty
  end

  it 'updates equipped gear in place and preserves individual upgrades and obsolete gear', :aggregate_failures do
    armor = Dc20::Item.find_by!(slug: 'deflecting_heavy')
    armor.update!(modifiers: { 'speeds.ground' => { 'type' => 'add', 'value' => -1 } })
    club = Dc20::Item.find_by!(slug: 'club')
    club.update!(info: { 'damage' => 1 })
    link = create(:character_item, item: armor, character: create(:dc20_character), notes: 'old', modifiers: { 'pd_base' => 1 })
    sync.call(apply: true)

    expect(link.reload).to have_attributes(item_id: armor.id, notes: 'old', modifiers: { 'pd_base' => 1 })
    expect(armor.reload.modifiers.keys).to contain_exactly('pd_base', 'ad_base', 'save_advantages.agi')
    expect(club.reload.info).to include('damage' => 1, 'retired' => true)
    expect(Dc20::Item.current).not_to include(club)
    expect(Dc20::Item.find_by!(slug: 'survival_kit').charges).to eq 5
    expect(Dc20::Item.find_by!(slug: 'healing_potion_5').data.price).to eq 100
  end

  it 'replaces old talent rewards with modifiers without changing existing IDs', :aggregate_failures do
    expansion = Dc20::Feat.find_by!(slug: 'martial_expansion')
    expansion.update!(info: { 'increase' => { 'maneuver_points' => 1 }, 'extra' => true })
    sync.call(apply: true)

    expect(expansion.reload.info).to eq('multiple' => true, 'extra' => true)
    expect(expansion.modifiers.dig('maneuver_points', 'value')).to eq 1
    expect(Dc20::Feat.find_by!(slug: 'skill_or_trade_increase')).to be_retired
    expect(Dc20::Feat.find_by!(slug: 'spell_scholar').info).to include('max' => 2, 'selection' => 'scholar')
  end

  it 'updates learned maneuvers and spells in place and adds Feint once', :aggregate_failures do
    pc = Dc20::Character.find(create(:dc20_character).id)
    tumble = Dc20::Feat.find_by!(slug: 'heroic_pass_through')
    aura = Dc20::Feat.find_by!(slug: 'unholy_aura')
    aura.update!(info: { 'school' => 'enchantment', 'other' => 1 })
    links = [tumble, aura].map { |feat| pc.feats.create!(feat: feat).id }
    expect(sync.call).to include({ slug: 'feint', action: :create })
    expect(Dc20::Feat.maneuvers.exists?(slug: 'feint')).to be false

    sync.call(apply: true)
    expect(sync.call).to be_empty
    expect(pc.reload.feats.ids).to match_array(links)
    expect(tumble.reload.title['en']).to eq 'Heroic Tumble'
    expect(aura.reload.info).to include('school' => 'nullification', 'other' => 1)
    expect(aura.origin_values).to eq %w[death doomed shadow tethered]
    expect(aura.price).to eq('ap' => 2, 'mp' => 1)
    expect(Dc20::Feat.maneuvers.find_by!(slug: 'feint').origin_value).to eq 'utility'
  end

  it 'replaces stale spell enhancements and keeps retired spells on existing sheets', :aggregate_failures do
    pc = Dc20::Character.find(create(:dc20_character).id)
    spell = Dc20::Feat.find_by!(slug: 'telekinesis', origin: 'spell')
    spell.update!(price: { ap: 1, mp: 1 }, info: { enhancements: [{ name: 'Old' }] })
    legacy = Dc20::Feat.find_by!(slug: 'druidcraft', origin: 'spell')
    link = pc.feats.create!(feat: legacy)
    sync.call(apply: true)

    expect(spell.reload.price).to eq('ap' => 1)
    expect(spell.info['enhancements'].first.dig('name', 'ru')).to eq 'Дальность'
    expect(link.reload.feat).to be_retired
    link.destroy!
    expect(CharactersContext::Dc20::Spells::AddCommand.new.call(character: pc, spell: legacy.reload)).to have_key(:errors)
    expect(pc.feats.where(feat: legacy)).to be_empty
  end

  it 'updates existing class mechanics and creates the new subclass features once', :aggregate_failures do
    rage = Dc20::Feat.find_by!(slug: 'expert_rage')
    rage.update!(exclude: ['rage'], continious: true)
    2.times { sync.call(apply: true) }

    expect(rage.reload.exclude).to be_empty
    expect(rage.continious).to be false
    expect(rage.conditions['level']).to eq 5
    expect(Dc20::Feat.find_by!(slug: 'innate_power').options.keys).to contain_exactly(
      'ancestral_bloodline', 'awakening_event', 'unstable_soul'
    )
    expect(Dc20::Feat.where(origin: 'subclass', origin_value: 'chaos').pluck(:slug)).to contain_exactly(
      'surge_of_chaos', 'expert_chaos', 'master_chaos'
    )
  end

  it 'updates class bonuses, die formulas and refresh periods in place', :aggregate_failures do
    maestro = Dc20::Feat.find_by!(slug: 'remarkable_repertoire')
    maestro.update!(info: { 'increase' => { 'skill_points' => 1 }, 'extra' => true })
    tactics = Dc20::Feat.find_by!(slug: 'adaptive_tactics')
    tactics.update!(limit_refresh: :combat)
    sync.call(apply: true)

    expect(maestro.reload.info).to include('increase' => { 'skill_points' => 2 }, 'extra' => true)
    expect(tactics.reload.limit_refresh).to eq 'turn'
    expect(tactics.description_eval_variables).to have_key('dice')
    expect(Dc20::Feat.find_by!(slug: 'font_of_inspiration')).to be_retired
    expect(Dc20::Feat.where(origin_value: 'long_death', origin: 'subclass').count).to eq 3
  end

  it 'rolls back ambiguous catalog changes', :aggregate_failures do
    2.times { Dc20::Item.create!(kind: 'shield', slug: 'crescent_shield') }
    expect { sync.call(apply: true) }.to raise_error(ActiveRecord::SoleRecordExceeded)
    expect(buckler.reload.info).to be_empty
  end
end
