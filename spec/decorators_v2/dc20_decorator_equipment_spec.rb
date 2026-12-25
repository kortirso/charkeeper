# frozen_string_literal: true

describe Dc20Decorator do
  let(:pc) { Dc20::Character.find(create(:dc20_character).id) }
  let(:catalog) { Dc20Catalog.rows('items').index_by { |row| row.fetch('slug') } }

  def equip(slug, state='hands', count=1)
    item = Dc20::Item.create!(catalog.fetch(slug))
    pc.items.create!(item: item, states: Character::Item.default_states.merge(state => count))
  end

  def move(link, state)
    link.update!(states: Character::Item.default_states.merge(state => 1))
  end

  it 'applies armor and shield modifiers only while worn and wielded', :aggregate_failures do
    original = pc.decorator
    armor = equip('defensive_insulated', 'equipment')
    shield = equip('round_shield')
    sheet = pc.decorator
    expect(sheet.pd_base).to eq original.pd_base + 1
    expect(sheet.ad_base).to eq original.ad_base + 1
    expect(sheet.save_advantages['agi']).to eq(-1)
    expect(sheet.speeds).to eq original.speeds
    expect(sheet.damages['fire']).to include(limited: true)
    expect(sheet.equipment_penalty).to eq 2
    expect(sheet.attacks.sole).to include(advantage: -2)

    pc.data.combat_expertise = %w[heavy_shield heavy_armor]
    expect(pc.decorator.attacks.last).to include(distance: '5/10', damage: 1, advantage: 0)
    move(shield, 'equipment')
    move(armor, 'backpack')
    expect(pc.decorator.damages).to be_empty
    expect(pc.decorator.save_advantages['agi']).to eq 0
    expect(pc.decorator.attacks.size).to eq 1
  end

  it 'applies both copies of a focus property after training, including training from a bonus', :aggregate_failures do
    focus = equip('grimoire')
    expect(pc.decorator.untrained_equipment).to eq ['focuses']
    expect(pc.decorator.equipment_penalty).to eq 0
    expect(pc.decorator.spell_attack).to eq 3
    create(:character_bonus, bonusable: pc, enabled: true,
                             value: { combat_expertise: { type: 'flat_concat', value: ['focuses'] } })
    expect(pc.decorator.spell_attack).to eq 5
    expect(pc.decorator.spell_check).to eq 3
    expect(pc.decorator.focus_properties.count('Vicious')).to eq 2
    expect(pc.data.combat_expertise).to be_empty
    move(focus, 'equipment')
    expect(pc.decorator.spell_attack).to eq 3
    equip('tarot_deck')
    expect(pc.decorator.spell_check).to eq 5
  end

  it 'requires a feature allowing natural weapons to be used for dual wielding' do
    %w[natural_weapon multi_attack].each do |slug|
      feat = Dc20::Feat.create!(slug: slug, origin: 'ancestry', kind: 'static')
      pc.feats.create!(feat: feat, ready_to_use: true)
      natural = pc.decorator.attacks.find { |entry| entry[:natural_weapon] }
      expect(natural[:dual_wield]).to eq(slug == 'multi_attack')
    end
  end

  it 'counts wielded weapons and copies, and grants style enhancements only with training', :aggregate_failures do
    sword = equip('short_sword')
    axe = equip('hand_axe', 'equipment')
    attack = pc.decorator.attacks.find { |row| row[:tags].key?('Pinpoint') }
    expect(attack[:tags]).not_to have_key('Sword')
    expect(attack[:dual_wield]).to be false
    pc.data.combat_expertise = %w[weapon]
    move(axe, 'hands')
    attacks = pc.decorator.attacks.select { |row| row[:dual_wield] }
    expect(attacks.size).to eq 2
    expect(attacks.flat_map { |row| row[:tags].keys }).to include('Sword', 'Axe', 'Quick Draw')
    move(axe, 'backpack')
    sword.update!(states: { hands: 2 })
    expect(pc.decorator.attacks.find { |row| row[:tags].key?('Sword') }[:dual_wield]).to be true
  end
end
