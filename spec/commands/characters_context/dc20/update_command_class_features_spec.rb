# frozen_string_literal: true

describe CharactersContext::Dc20::UpdateCommand do
  include Dc20FeatureHelpers

  let(:pc) do
    CharactersContext::Dc20::CreateCommand.new.call(
      user: create(:user), name: 'Kai', main_class: main_class, default_ancestry: 'human'
    ).fetch(:result)
  end

  def change(slug, **params)
    link = pc.reload.feats.joins(:feat).find_by!(feats: { slug: slug })
    CharactersContext::ChangeFeatCommand.new.call(character_feat: link, **params)
  end

  def sheet
    pc.reload.decorator
  end

  def slugs
    sheet.features.pluck(:slug)
  end

  context 'for a monk' do
    let(:main_class) { 'monk' }

    around { |example| I18n.with_locale(:en) { example.run } }

    it 'keeps meditation separate from purchased ranks and expires it on a short rest', :aggregate_failures do
      class_feature('meditation', choices: %w[insight])
      skill = -> { sheet.skills.find { |item| item[:slug] == 'insight' } }
      base = skill.call.fetch(:modifier)
      change('meditation', value: 'insight')
      expect(skill.call).to include(level: 0, temporary_rank: 1, modifier: base + 2)
      described_class.new.call(character: pc, skill_levels: { 'insight' => 1 })
      expect(skill.call).to include(level: 1, temporary_rank: 0, modifier: base + 2)
      advance_to(pc, 5)
      expect(skill.call).to include(level: 1, temporary_rank: 1, modifier: base + 4)
      CharactersContext::Dc20::Rest::PerformCommand.new.call(character: pc, value: 'short')
      expect(skill.call).to include(level: 1, temporary_rank: 0, modifier: base + 2)
      expect(sheet.features.find { |item| item[:slug] == 'meditation' }[:value]).to be_nil
    end

    def monk_training
      class_feature('monk_training', choices: %w[axe sword], kind: 'many_from_list',
                                     info: { choice_limits: { 1 => 1, 5 => 2 } },
                                     bonuses: { speed_modifier: 2, jump: 2, pd_base: 2 })
      create(:dc20_feat, :monk_stance)
      create(:dc20_option, :stance, slug: 'gazelle_stance',
                                    bonuses: { 'speed_modifier' => 3, 'save_advantages.agi' => 1 })
      create(:dc20_option, :stance, slug: 'turtle_stance',
                                    modifiers: { 'save_advantages.mig' => { type: 'add', value: '1' },
                                                 'damages' => { type: 'concat', value: %w[bludge limited] } })
    end

    it 'applies Iron Palm and only the active stance', :aggregate_failures do
      monk_training
      class_feature('meditation')
      %w[spiritual_balance monk_stamina_regen].each { |slug| class_feature(slug, info: { retired: true }) }
      expect(slugs).to include('monk_training', 'monk_stance', 'meditation')
      expect(slugs & %w[spiritual_balance monk_stamina_regen]).to be_empty
      expect(change('monk_training', value: %w[axe sword])).to have_key(:errors)
      change('monk_training', value: ['axe'])
      expect(sheet.speeds['ground']).to eq 7
      expect(sheet.jump).to eq 3
      expect(sheet.precision_defense[:default]).to eq 7
      palm = sheet.attacks.find { |item| item[:name] == 'Iron Palm' }
      expect(palm).to include(damage: 1, heavy_damage: 3, critical_bonus: 2)
      expect(palm[:tags].keys).to include('Impact', 'Axe')
      change('monk_stance', value: %w[gazelle_stance turtle_stance])
      expect(sheet.speeds['ground']).to eq 7
      change('gazelle_stance', active: true)
      expect(sheet.speeds['ground']).to eq 10
      expect(sheet.save_advantages['agi']).to eq 1
      expect(change('turtle_stance', active: true)).to have_key(:errors)
    end

    def create_astral_self_features
      monk_training
      class_feature('expert_monk', 5, modifiers: { iron_palm_properties: { type: 'flat_concat', value: ['Reach'] } })
      class_feature('master_monk', 9, modifiers: { speed_modifier: { type: 'add', value: '2', requires_active: 'stance' } })
      subclass_feature('astral_self', 'astral_awakening',
                       modifiers: { damages: { type: 'concat', value: %w[psychic resist], requires_active: 'stance' } })
      subclass_feature('astral_self', 'master_mystic_soul', 10)
    end

    it 'combines two stances at level nine and clears both after combat', :aggregate_failures do
      create_astral_self_features
      advance_to(pc, 5, subclass: 'astral_self')
      change('monk_stance', value: %w[gazelle_stance turtle_stance])
      change('gazelle_stance', active: true)
      change('monk_training', value: %w[axe sword])
      expect(sheet.attacks.find { |item| item[:name] == 'Iron Palm' }[:tags].keys).to include('Sword', 'Reach')
      expect(sheet.damages.dig('psychic', :multi)).to eq 1
      advance_to(pc, 9)
      described_class.new.call(character: pc, healing: { amount: sheet.health.fetch('max') })
      expect(change('turtle_stance', active: true)).to have_key(:result)
      expect(sheet.speeds['ground']).to eq 12
      expect(sheet.damages.dig('bludge', :limited)).to be true
      expect(sheet.save_advantages['mig']).to eq 1
      CharactersContext::Dc20::Rest::PerformCommand.new.call(character: pc, value: 'combat')
      expect(sheet.save_advantages.values).to all(eq(0))
      expect(sheet.damages).to be_empty
      expect(sheet.speeds['ground']).to eq 7
      advance_to(pc, 10)
      expect(slugs).to include('master_mystic_soul', 'master_monk')
    end

    it 'expands the stance list without changing a previous subclass slug', :aggregate_failures do
      stances = %w[bear_stance eagle_stance wolf_stance bull_stance]
      create(:dc20_feat, :monk_stance, choices: stances)
      stances.each { |slug| create(:dc20_option, :stance, slug: slug) }
      subclass_feature('shifting_tide', 'ebb_and_flow')
      subclass_ranks('shifting_tide')
      advance_to(pc, 3, subclass: 'shifting_tide')
      choices = %w[bear_stance eagle_stance wolf_stance]
      expect(change('monk_stance', value: choices)).to have_key(:errors)
      advance_to(pc, 5)
      expect(change('monk_stance', value: choices)).to have_key(:result)
      advance_to(pc, 10)
      change('monk_stance', value: choices + ['bull_stance'])
      expect(slugs).to include(*choices, 'bull_stance', 'ebb_and_flow', 'expert_shifting_tide', 'master_shifting_tide')
    end
  end

  context 'for a spellblade' do
    let(:main_class) { 'spellblade' }

    it 'skips bulk insertion when only removing a maneuver', :aggregate_failures do
      %w[feint parry].each { |slug| create(:dc20_maneuver, slug: slug) }
      described_class.new.call(character: pc, maneuvers: %w[feint parry])
      allow(Character::Feat).to receive(:upsert_all).and_call_original
      described_class.new.call(character: pc, maneuvers: ['feint'])

      expect(Character::Feat).not_to have_received(:upsert_all)
      expect(slugs).to include('feint')
      expect(slugs).not_to include('parry')
    end

    it 'allows extra maneuvers, preserves legacy choices and rejects unknown additions', :aggregate_failures do
      %w[feint parry heroic_pass_through].each { |slug| create(:dc20_maneuver, slug: slug) }
      pc.data.maneuvers = %w[legacy]
      pc.save!
      change_maneuvers = ->(*values) { described_class.new.call(character: pc, maneuvers: ['legacy', *values]) }

      expect(change_maneuvers.call('feint')).to have_key(:result)
      expect(slugs).to include('feint')
      expect(pc.decorator.maneuver_points).to eq 1
      expect(change_maneuvers.call('feint', 'parry')).to have_key(:result)
      expect(slugs).to include('feint', 'parry')
      expect(change_maneuvers.call('feint', 'feint')).to have_key(:errors)
      expect(change_maneuvers.call('invalid')).to have_key(:errors)
      expect(pc.reload.data.maneuvers).to eq %w[legacy feint parry]
      expect(change_maneuvers.call('heroic_pass_through')).to have_key(:result)
      expect(slugs).to include('heroic_pass_through')
      expect(slugs).not_to include('feint')
      expect(pc.reload.data.maneuvers).to eq %w[legacy heroic_pass_through]
    end

    def disciplines
      limits = { choice_limits: { 1 => 2, 5 => 3 }, option_levels: { vitality: 5 } }
      class_feature('spellblade_disciplines', choices: %w[warrior spellblock magus vitality blink_blade],
                                              kind: 'many_from_list', info: limits)
      bonuses = { 'health.death_threshold' => -1, 'maneuver_points' => 1, 'max_health' => 1 }
      option('spellblade_disciplines', 'warrior', training: %w[heavy_armor], bonuses: bonuses)
    end

    def spellblock
      create(:dc20_maneuver, slug: 'endure')
      option('spellblade_disciplines', 'spellblock', info: { feats: ['endure'] })
    end

    it 'applies the Warrior modifier once and keeps separately learned Endure', :aggregate_failures do
      disciplines
      spellblock
      described_class.new.call(character: pc, maneuvers: ['endure'])
      threshold = sheet.health['death_threshold']
      2.times { change('spellblade_disciplines', value: %w[warrior spellblock]) }
      expect(sheet.health['death_threshold']).to eq(threshold - 1)
      change('spellblade_disciplines', value: ['magus'])
      expect(sheet.health['death_threshold']).to eq threshold
      expect(slugs.count('endure')).to eq 1
    end

    def create_paladin_features
      disciplines
      option('spellblade_disciplines', 'magus', info: { spell_choice: true }, bonuses: { spells: 1, max_mana_points: 1 })
      option('spellblade_disciplines', 'vitality', bonuses: { max_mana_points: 1 })
      %w[heal cleanse].each { |slug| create(:dc20_spell, slug: slug) }
      subclass_feature('paladin', 'paladin_spells', info: { feats: %w[heal cleanse] }, bonuses: { spells: 2 })
      subclass_feature('paladin', 'master_paladin', 10)
      class_feature('master_spellblade', 9)
    end

    it 'keeps the two base schools and grants Paladin spells without consuming the school choices', :aggregate_failures do
      create_paladin_features
      described_class.new.call(character: pc, spell_filter: { schools: %w[nullification elemental] })
      change('spellblade_disciplines', value: %w[warrior magus])
      change('magus', value: 'school_divination')
      expect(sheet.combat_expertise).to include('heavy_armor')
      expect(sheet.maneuver_points).to eq 2
      expect(sheet.health['max']).to eq 7
      expect(sheet.mana_points['max']).to eq 4
      expect(change('spellblade_disciplines', value: %w[warrior vitality])).to have_key(:errors)
      2.times { advance_to(pc, 7, subclass: 'paladin') }
      change('spellblade_disciplines', value: %w[warrior magus vitality])
      expect(sheet.spell_filter).to include('schools' => %w[nullification elemental])
      expect(sheet.spell_filter['bonus_schools']).to contain_exactly('invocation', 'divination')
      expect(sheet.spells).to eq 7
      expect(sheet.mana_points['max']).to eq 11
      expect(pc.feats.joins(:feat).where(feats: { origin: 7 }).pluck('feats.slug')).to contain_exactly('heal', 'cleanse')
      advance_to(pc, 10)
      expect(slugs).to include('master_paladin', 'master_spellblade')
    end

    def create_rune_knight_features
      disciplines
      spellblock
      subclass_feature('rune_knight', 'rune_weapon', choices: %w[lightning_rune wind_rune], kind: 'many_from_list')
      option('rune_weapon', 'lightning_rune', continious: true, info: { activation_group: 'rune' },
                                              bonuses: { starting_movement: 2, speed_modifier: 2 })
      option('rune_weapon', 'wind_rune', continious: true, info: { activation_group: 'rune' }, bonuses: { jump: 4 })
      subclass_feature('rune_knight', 'master_rune_knight', 10)
    end

    it 'limits equipped runes separately and grants Endure only with Spellblock', :aggregate_failures do
      create_rune_knight_features
      advance_to(pc, 3, subclass: 'rune_knight')
      change('spellblade_disciplines', value: %w[spellblock blink_blade])
      described_class.new.call(character: pc, maneuvers: [])
      expect(slugs).to include('endure')
      change('rune_weapon', value: %w[lightning_rune wind_rune])
      change('lightning_rune', active: true)
      expect(sheet.starting_movement).to eq 2
      expect(sheet.speeds['ground']).to eq 7
      expect(change('wind_rune', active: true)).to have_key(:errors)
      advance_to(pc, 7)
      expect(change('wind_rune', active: true)).to have_key(:result)
      expect(sheet.jump).to eq 5
      change('spellblade_disciplines', value: ['blink_blade'])
      expect(slugs).not_to include('endure')
      advance_to(pc, 10)
      expect(slugs).to include('master_rune_knight')
    end
  end

  context 'for a warlock' do
    let(:main_class) { 'warlock' }

    before do
      class_feature('pact_boon', choices: %w[pact_weapon pact_spell pact_armor pact_familiar], bonuses: { max_health: 1 })
    end

    def create_eldritch_features
      option('pact_boon', 'pact_weapon', bonuses: { maneuver_points: 2 })
      option('pact_boon', 'pact_spell', bonuses: { spells: 2 })
      class_feature('improved_pact_weapon', conditions: { level: 5, selected_feature: 'pact_weapon' },
                                            bonuses: { maneuver_points: 1, max_health: 1 })
      class_feature('master_warlock', 9)
      subclass_feature('eldritch', 'otherworldly_gift', bonuses: { 'save_advantages.int' => 1 }, resistances: %w[psychic])
      subclass_feature('eldritch', 'master_eldritch', 10)
    end

    it 'grants only the chosen boon and scales the pact and contract', :aggregate_failures do
      create_eldritch_features
      expect(sheet.health['max']).to eq 6
      change('pact_boon', value: 'pact_weapon')
      expect(sheet.maneuver_points).to eq 2
      advance_to(pc, 5, subclass: 'eldritch')
      expect(sheet.maneuver_points).to eq 3
      expect(sheet.health['max']).to eq 11
      expect(sheet.save_advantages['int']).to eq 1
      expect(sheet.damages.dig('psychic', :multi)).to eq 1
      change('pact_boon', value: 'pact_spell')
      expect(sheet.maneuver_points).to eq 0
      expect(sheet.spells).to eq 8
      advance_to(pc, 10)
      expect(slugs).to include('master_eldritch', 'master_warlock')
      expect(slugs).not_to include('pact_weapon')
    end

    def create_pact_armor
      option('pact_boon', 'pact_armor', continious: true, bonuses: { maneuver_points: 3, ad_base: 1 }, resistances: %w[radiant])
      effects = %w[ad pd].to_h do |key|
        ["#{key}_base", { type: 'add', value: '1', requires_active: 'pact_armor', requires_value: key }]
      end
      class_feature('improved_pact_armor', choices: %w[ad pd], conditions: { level: 5, selected_feature: 'pact_armor' },
                                           modifiers: effects)
    end

    it 'limits pact armor benefits to the time it is worn', :aggregate_failures do
      create_pact_armor
      advance_to(pc, 5)
      defense = sheet.area_defense[:default]
      change('pact_boon', value: 'pact_armor')
      expect(sheet.maneuver_points).to eq 0
      change('pact_armor', active: true)
      expect(sheet.maneuver_points).to eq 3
      expect(sheet.area_defense[:default]).to eq(defense + 1)
      expect(sheet.damages.dig('radiant', :multi)).to eq 1
      change('improved_pact_armor', value: 'ad')
      expect(sheet.area_defense[:default]).to eq(defense + 2)
      precision = sheet.precision_defense[:default]
      change('improved_pact_armor', value: 'pd')
      expect(sheet.precision_defense[:default]).to eq(precision + 1)
      expect(sheet.area_defense[:default]).to eq(defense + 1)
      change('pact_armor', active: false)
      expect(sheet.precision_defense[:default]).to eq precision
      expect(sheet.area_defense[:default]).to eq defense
      expect(sheet.damages).to be_empty
    end

    it 'grants Call Familiar once and preserves the fey key for Trickster', :aggregate_failures do
      option('pact_boon', 'pact_familiar', info: { feats: ['summon_familiar'] })
      subclass_feature('fey', 'aspect_of_the_trickster')
      subclass_ranks('fey', 'trickster')
      familiar = create(:dc20_spell, slug: 'summon_familiar')
      2.times { change('pact_boon', value: 'pact_familiar') }
      expect(pc.feats.where(feat: familiar).count).to eq 1
      change('pact_boon', value: 'pact_spell')
      expect(pc.feats.where(feat: familiar)).to be_empty
      pc.feats.create!(feat: familiar, ready_to_use: true)
      change('pact_boon', value: 'pact_familiar')
      change('pact_boon', value: 'pact_armor')
      expect(pc.feats.where(feat: familiar).count).to eq 1
      advance_to(pc, 10, subclass: 'fey')
      expect(slugs).to include('aspect_of_the_trickster', 'expert_trickster', 'master_trickster')
    end
  end

  context 'for a wizard' do
    let(:main_class) { 'wizard' }

    before do
      subclass_feature('portal_mage', 'portal_magic', bonuses: { 'spell_filter.teleportation_bonus' => 1, 'spells' => 1 })
    end

    it 'tracks the signature school and keeps the teleportation limit separate', :aggregate_failures do
      class_feature('spell_school_initiate', choices: %w[elemental], bonuses: { spells: 2 })
      class_feature('arcane_sigil', kind: 'many_from_list', info: { choice_limits: { 1 => 1, 7 => 2 }, spell_choice: true })
      class_feature('expert_wizard', 5, bonuses: { spells: 1 })
      class_feature('master_wizard', 9, bonuses: { mana_spend_limit: 1, max_mana_points: 2 })
      subclass_feature('portal_mage', 'master_gateweaver', 10)
      expect(sheet.spells).to eq 6
      change('spell_school_initiate', value: 'elemental')
      expect(sheet.spell_filter['signature_school']).to eq 'elemental'
      expect(change('arcane_sigil', value: %w[tag_fire school_elemental])).to have_key(:errors)
      advance_to(pc, 7, subclass: 'portal_mage')
      expect(change('arcane_sigil', value: %w[tag_fire school_elemental])).to have_key(:result)
      expect(sheet.spells).to eq 11
      expect(sheet.spell_filter['tags']).to eq ['teleportation']
      expect(sheet.spell_filter['teleportation_bonus']).to eq 1
      expect(sheet.mana_spend_limit).to eq 4
      advance_to(pc, 10)
      expect(sheet.mana_points['max']).to eq 23
      expect(sheet.mana_spend_limit).to eq 6
      expect(slugs).to include('portal_magic', 'master_gateweaver', 'master_wizard')
    end

    it 'includes the Witch curse tag and poison resistance only for the Witch', :aggregate_failures do
      subclass_feature('witch', "coven's_gift", resistances: %w[poison])
      subclass_ranks('witch')
      advance_to(pc, 10, subclass: 'witch')
      expect(sheet.damages.dig('poison', :multi)).to eq 1
      expect(sheet.spell_filter['tags']).to eq ['curse']
      expect(slugs).to include("coven's_gift", 'expert_witch', 'master_witch')
      expect(slugs).not_to include('portal_magic')
    end
  end
end
