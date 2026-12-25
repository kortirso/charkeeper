# frozen_string_literal: true

require_relative '../../script/migrate_dc20_characters'

describe MigrateDc20Characters do
  subject(:migration) { described_class.new }

  let(:pc) { create(:dc20_character, data: legacy) }
  let(:legacy) do
    {
      'level' => 8, 'main_class' => 'sorcerer', 'subclass' => 'angelic', 'ancestries' => ['beastborn'],
      'ancestry_points' => -2, 'combat_expertise' => %w[weapon heavy_shield light_shield],
      'abilities' => { 'mig' => 1, 'int' => 2, 'agi' => 3, 'cha' => 2 },
      'health' => { 'current' => 7, 'temp' => 3 }, 'mana_points' => { 'current' => 40 },
      'skill_levels' => { 'animal' => 2 }, 'skill_points' => 1, 'talent_points' => 2,
      'selected_talents' => { 'old' => 2 }, 'conditions_v2' => { 'invisible' => 1 },
      'resistances' => [['cold', 'resist', 2]], 'trade_knowledge' => { 'Herbalism' => 'int' },
      'trade_levels' => { 'Herbalism' => 2 }, 'private_extension' => { 'custom' => true }
    }
  end

  def raw
    Character.where(id: pc.id).pick(:data)
  end

  def related
    [pc.notes, pc.feats, pc.items, pc.bonuses, pc.children].map do |rows|
      rows.reload.map(&:attributes).sort_by { |row| row['id'] }
    end
  end

  def populate
    pc.notes.create!(title: 'Notes', value: 'Keep me')
    create(:character_bonus, bonusable: pc, enabled: true, value: { initiative: { type: 'add', value: 1 } })
    item = Dc20::Item.create!(kind: 'shield', slug: 'buckler')
    pc.items.create!(item: item, states: Character::Item.default_states.merge('hands' => 1), notes: 'engraved')
    feat = Dc20::Feat.create!(kind: 'static', origin: 'talent', slug: 'old_talent', info: { retired: true })
    pc.feats.create!(feat: feat, used_count: 1)
    create(:dc20_wild_form, parent: pc)
    create(:dc20_summon, parent: pc)
  end

  it 'previews, applies once, and restores the exact source JSON without changing links', :aggregate_failures do
    populate
    previous = related
    report = migration.call(ids: [pc.id]).sole
    expect(report[:changes].keys).to contain_exactly('combat_expertise', 'mana_points')
    expect(report[:review]).to include(:beastborn, :subclass, :ancestry_budget, :talents, :resistances, :initiative)
    expect(raw).to eq legacy
    Dir.mktmpdir do |dir|
      file = File.join(dir, 'snapshot.json')
      expect(migration.call(ids: [pc.id], apply: true, snapshot: file)).to eq [report]
      expect(raw).to eq legacy.merge('combat_expertise' => %w[weapon shield], 'mana_points' => { 'current' => 15 })
      expect(migration.call(ids: [pc.id], apply: true, snapshot: file).sole[:changes]).to be_empty
      expect(related).to eq previous
      migration.restore(snapshot: file)
      expect(raw).to eq legacy
      expect(related).to eq previous
    end
  end

  it 'refuses to overwrite a snapshot or later changes to the sheet', :aggregate_failures do
    Dir.mktmpdir do |dir|
      file = File.join(dir, 'copy.json')
      migration.call(ids: [pc.id], apply: true, snapshot: file)
      pc.update!(data: legacy.merge('money' => 1))
      expect { migration.call(ids: [pc.id], apply: true, snapshot: file) }.to raise_error(Errno::EEXIST)
      expect { migration.restore(snapshot: file) }.to raise_error(ActiveRecord::StaleObjectError)
      expect(raw['money']).to eq 1
    end
  end

  it 'caps resources against the true form, preserving temporary HP and negative HP', :aggregate_failures do
    form = create(:dc20_wild_form, parent: pc)
    pc.update!(data: legacy.merge('wild_form' => form.id, 'rest_points' => { 'current' => 50 }))
    changes = migration.call(ids: [pc.id]).sole[:changes]
    expect(changes).not_to have_key('health')
    expect(changes.dig('rest_points', 'current')).to eq 15
    pc.update!(data: legacy.merge('health' => { 'current' => -3, 'temp' => 3 }))
    expect(migration.call(ids: [pc.id]).sole[:changes]).not_to have_key('health')
    pc.update!(data: legacy.merge('health' => { 'current' => 45, 'temp' => 3 }))
    expect(migration.call(ids: [pc.id]).sole[:changes]['health']).to eq('current' => 15, 'temp' => 3)
  end
end
