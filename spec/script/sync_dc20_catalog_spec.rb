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
    expect(Dc20::Item.count).to eq 6

    sync.call(apply: true)
    expect(sync.call(apply: true)).to be_empty
    expect(custom.reload.info).to be_empty
    expect(buckler.reload.info).to eq('type' => 'shield', 'features' => [])
    expect(buckler.modifiers.dig('pd_base', 'value')).to eq 2
    expect(Dc20::Item.find_by!(slug: 'crescent_shield').info['features']).to eq %w[Grasp]
    expect(Dc20::Item.find_by!(slug: 'tower_shield').modifiers.keys).to eq %w[ad_base]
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
