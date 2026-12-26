# frozen_string_literal: true

describe CharactersContext::Dc20::UpdateCommand do
  include Dc20FeatureHelpers

  subject(:update) { described_class.new }

  let(:main_class) { 'sorcerer' }
  let(:pc) do
    CharactersContext::Dc20::CreateCommand.new.call(
      user: create(:user), name: 'Kei', main_class: main_class, default_ancestry: 'human'
    ).fetch(:result)
  end

  def slugs
    pc.reload.feats.joins(:feat).pluck('feats.slug')
  end

  def change(**attributes)
    update.call(character: pc, **attributes)
  end

  it 'keeps specific multiclass features when refreshing the main class', :aggregate_failures do
    feats = %w[rage berserker].map { |slug| class_feature(slug, origin_value: 'barbarian') }
    class_feature('expert_rage', 5, origin_value: 'barbarian')
    class_feature('expert_sorcerer', 5)
    subclass_feature('chaos', 'shattering_force')
    add = CharactersContext::Dc20::Feats::AddCommand.new
    feats.each { |feat| add.call(character: pc, feat: feat) }
    advance_to(pc, 5, subclass: 'chaos')
    expect(slugs).to include('rage', 'berserker', 'shattering_force', 'expert_sorcerer')
    expect(slugs).not_to include('expert_rage')
  end

  it 'checks prerequisites on creation and skips retired level two features', :aggregate_failures do
    %w[conditional retired].each_with_index do |slug, index|
      conditions = index.zero? ? { level: 1, selected_feature: 'other' } : { level: 2 }
      class_feature(slug, conditions: conditions)
    end
    expect(slugs & %w[conditional retired]).to be_empty
    change(level: 2).fetch(:result)
    expect(slugs & %w[conditional retired]).to be_empty
  end

  it 'preserves existing retired features without granting them to new characters', :aggregate_failures do
    legacy = class_feature('meta_magic', info: { retired: true })
    expect(slugs).not_to include('meta_magic')
    pc.feats.create!(feat: legacy, ready_to_use: true)
    change(level: 2).fetch(:result)
    expect(slugs.count('meta_magic')).to eq 1
  end

  it 'checks class and level on advancement and prevents replacing a current subclass', :aggregate_failures do
    expect(change(level: 2, subclass: 'chaos')).to have_key(:errors)
    change(level: 2).fetch(:result)
    expect(change(level: 3, subclass: 'spirit_guardian')).to have_key(:errors)
    expect(change(level: 3, subclass: 'draconic')).to have_key(:errors)
    expect(pc.reload.data.level).to eq 2
    expect(change(level: 3, subclass: 'paragon')).to have_key(:result)
    expect(change(subclass: 'spellweaver')).to have_key(:errors)
    expect(pc.reload.data.trade_points).to eq 5
  end

  it 'keeps old choices until explicitly replaced and catches up without repeating trade points', :aggregate_failures do
    subclass_feature('spellweaver', 'exacting_hand')
    subclass_ranks('spellweaver')
    pc.data.subclass = 'angelic'
    pc.data.level = 10
    pc.save!
    change(name: 'Kei II')
    expect(pc.reload.data.subclass).to eq 'angelic'
    2.times { change(subclass: 'spellweaver') }
    expect(slugs).to include('exacting_hand', 'expert_spellweaver', 'master_spellweaver')
    expect(slugs).to eq slugs.uniq
    expect(pc.data.trade_points).to eq 4
    expect(pc.data.subclass).to eq 'spellweaver'
    expect(pc.decorator.spell_filter).not_to have_key('tags')
  end

  def create_chaos_features
    class_feature('overload_magic')
    class_feature('innate_power', bonuses: { max_mana_points: 1 })
    class_feature('sorcerer_sorcery')
    class_feature('expert_sorcerer', 5)
    class_feature('master_sorcerer', 9)
    subclass_feature('chaos', 'surge_of_chaos', bonuses: { spells: 1 })
    subclass_ranks('chaos')
  end

  it 'unlocks class and Chaos features at their milestones and grants the bonus spell once', :aggregate_failures do
    create_chaos_features
    expect(slugs).to include('overload_magic', 'innate_power', 'sorcerer_sorcery')
    expect(pc.decorator.mana_points).to include('current' => 7, 'max' => 7)
    2.times { advance_to(pc, 3, subclass: 'chaos') }
    expect(slugs).to include('surge_of_chaos')
    expect(slugs & %w[expert_sorcerer expert_chaos]).to be_empty
    expect(pc.data.trade_points).to eq 5
    expect(pc.decorator.spells).to eq 6
    expect(pc.decorator.spell_filter['tags']).to eq %w[chaos]
    { 5 => 'expert_sorcerer', 7 => 'expert_chaos', 9 => 'master_sorcerer', 10 => 'master_chaos' }.each do |level, slug|
      change(level: level - 1).fetch(:result)
      expect(slugs).not_to include(slug)
      2.times { change(level: level).fetch(:result) }
      expect(slugs.count(slug)).to eq 1
    end
    expect(pc.data.ancestry_points).to eq 2
  end

  it 'uses the chosen origin without stacking it on repeat updates', :aggregate_failures do
    class_feature('innate_power', choices: %w[ancestral_bloodline awakening_event])
    subclass_feature('chaos', 'surge_of_chaos', bonuses: { spells: 1 })
    2.times { change(selected_features: { innate_power: 'ancestral_bloodline' }) }
    expect(pc.reload.data.ancestry_points).to eq 2
    expect(pc.decorator(simple: true).ancestry_limit).to eq 3
    2.times { advance_to(pc, 5) }
    expect(pc.reload.data.ancestry_points).to eq 6
    change(selected_features: { innate_power: 'awakening_event' }, subclass: 'chaos')
    expect(pc.reload.data.ancestry_points).to eq 2
    expect(pc.decorator.spells).to eq 11
    expect(change(spell_filter: { origin_tags: %w[fire fire] })).to have_key(:errors)
    change(spell_filter: { source: 'arcane', origin_tags: %w[fire healing] })
    expect(pc.reload.decorator.spell_filter).to include('source' => 'arcane', 'tags' => %w[fire healing chaos])
  end

  def overload_recovery(penalties)
    penalties.transform_values { { type: 'add', value: '1', requires_active: 'overload_magic' } }
  end

  it 'applies Overload only while active', :aggregate_failures do
    penalties = %w[mig agi int cha death].index_with { -1 }.transform_keys { |key| "save_advantages.#{key}" }
    class_feature('overload_magic', continious: true, bonuses: penalties.merge(spell_attack: 5, spell_check: 5))
    partial = penalties.slice('save_advantages.int', 'save_advantages.cha')
    subclass_feature('spellweaver', 'exacting_hand', modifiers: overload_recovery(partial))
    subclass_feature('spellweaver', 'expert_spellweaver', 7, modifiers: overload_recovery(penalties.except(*partial.keys)))
    base = pc.decorator.spell_attack
    pc.feats.joins(:feat).find_by!(feats: { slug: 'overload_magic' }).update!(active: true)
    expect(pc.reload.decorator.spell_attack).to eq(base + 5)
    expect(pc.decorator.spell_check).to eq(base + 5)
    expect(pc.decorator.save_advantages.values).to all(eq(-1))
    advance_to(pc, 3, subclass: 'spellweaver')
    expect(pc.reload.decorator.save_advantages).to eq('mig' => -1, 'agi' => -1, 'int' => 0, 'cha' => 0, 'death' => -1)
    advance_to(pc, 7)
    expect(pc.reload.decorator.save_advantages.values).to all(eq(0))
  end

  it 'grants the skill bonus once when multiclassing into Rogue', :aggregate_failures do
    add = CharactersContext::Dc20::Feats::AddCommand.new
    points = pc.data.skill_points
    finesse = create(:dc20_feat, :roguish_finesse)
    2.times { add.call(character: pc, feat: finesse) }
    change(level: 2)
    expect(pc.reload.data.skill_points).to eq points + 3
    expect(pc.decorator.skills).to all(include(class_expertise: true))
  end

  {
    'champion' => ['sentinel', 'stalwart protector'],
    'commander' => %w[crusader virtuous_vanguard],
    'rogue' => %w[long_death thousand_cuts]
  }.each do |klass, (subclass, first_feature)|
    context "for a #{klass} with the #{subclass} subclass" do
      let(:main_class) { klass }

      it 'unlocks subclass features at levels 3, 7 and 10', :aggregate_failures do
        subclass_feature(subclass, first_feature)
        subclass_ranks(subclass)
        advance_to(pc, 3, subclass: subclass)
        expect(slugs).to include(first_feature)
        expect(slugs).not_to include("expert_#{subclass}")
        advance_to(pc, 7)
        expect(slugs).to include("expert_#{subclass}")
        expect(slugs).not_to include("master_#{subclass}")
        advance_to(pc, 10)
        expect(slugs).to include("master_#{subclass}")
      end
    end
  end

  context 'for a Bard' do
    let(:main_class) { 'bard' }

    it 'applies Maestro bonuses once and fixes the school to Enchantment', :aggregate_failures do
      class_feature('remarkable_repertoire', info: { increase: { skill_points: 2 } }, bonuses: { spells: 2 })
      class_feature('bardic_performance')
      class_feature('crowd_pleaser')
      class_feature('expert_bard', 5, info: { increase: { skill_points: 2 } }, bonuses: { spells: 1 })
      class_feature('master_bard', 9)
      %w[font_of_inspiration bard_stamina_regen].each { |slug| class_feature(slug, info: { retired: true }) }
      subclass_feature('jester', 'antagonizing_act')
      subclass_ranks('jester')
      expect(pc.data.skill_points).to eq 8
      expect(pc.decorator.spells).to eq 6
      expect(pc.decorator.spell_filter['schools']).to eq %w[enchantment]
      expect(slugs).to include('remarkable_repertoire', 'bardic_performance', 'crowd_pleaser')
      expect(slugs & %w[font_of_inspiration bard_stamina_regen]).to be_empty
      2.times { advance_to(pc, 5) }
      expect(pc.reload.data.skill_points).to eq 13
      expect(pc.decorator.spells).to eq 9
      advance_to(pc, 10, subclass: 'jester')
      expect(slugs).to include('antagonizing_act', 'expert_jester', 'master_bard', 'master_jester')
    end

    it 'grants Charm and Command exactly once, including a spell learned before subclass selection', :aggregate_failures do
      create(:dc20_spell, slug: 'command', user: create(:user))
      charm, command = %w[charm command].map { |slug| create(:dc20_spell, slug: slug) }
      class_feature('remarkable_repertoire', bonuses: { spells: 3 })
      subclass_feature('eloquence', 'adept_eloquence', info: { feats: ['charm'] }, bonuses: { spells: 1 })
      subclass_feature('eloquence', 'expert_eloquence', 7, info: { feats: ['command'] }, bonuses: { spells: 1 })
      pc.feats.create!(feat: charm)
      advance_to(pc, 3, subclass: 'eloquence')
      expect(slugs.count(charm.slug)).to eq 1
      expect(slugs).not_to include(command.slug)
      2.times { advance_to(pc, 7) }
      expect(pc.feats.where(feat: command).count).to eq 1
      expect(slugs.count(command.slug)).to eq 1
      expect(pc.decorator.spells).to eq 12
    end
  end

  context 'for a Champion' do
    let(:main_class) { 'champion' }

    def create_hero_features
      class_feature('adaptive_tactics', limit_refresh: 'turn', bonuses: { maneuver_points: 1 },
                                        description: { en: 'Tactical die d{{die}}' },
                                        description_eval_variables: { die: 'if(level >= 9, 12, 8)' })
      subclass_feature('hero', 'hero resolve', limit_refresh: 'combat')
      class_feature('master_champion', 9, bonuses: { stamina_spend_limit: 1, max_stamina_points: 1 })
    end

    it 'refreshes only the tactical die at turn end and grants the mastery limits at nine', :aggregate_failures do
      create_hero_features
      advance_to(pc, 3, subclass: 'hero')
      expect(pc.decorator.maneuver_points).to eq 4
      die = pc.feats.joins(:feat).find_by!(feats: { slug: 'adaptive_tactics' })
      surge = pc.feats.joins(:feat).find_by!(feats: { slug: 'hero resolve' })
      [die, surge].each { |feature| feature.update!(used_count: 1) }
      rest = CharactersContext::Dc20::Rest::PerformCommand.new
      rest.call(character: pc, value: 'turn')
      expect(die.reload.used_count).to eq 0
      expect(surge.reload.used_count).to eq 1
      rest.call(character: pc, value: 'combat')
      expect(surge.reload.used_count).to eq 0
      advance_to(pc, 8)
      expect(pc.decorator.stamina_spend_limit).to eq 4
      advance_to(pc, 9)
      expect(pc.decorator.stamina_spend_limit).to eq 6
      expect(pc.decorator.stamina_points['max']).to eq 7
      expect(pc.decorator.mana_spend_limit).to eq 5
      expect(pc.decorator.features.find { |item| item[:slug] == 'adaptive_tactics' }[:description]).to include('12')
    end
  end

  context 'for a Rogue' do
    let(:main_class) { 'rogue' }

    it 'raises the skill cap without spending expertise and gains Agility advantage from Swashbuckler', :aggregate_failures do
      create(:dc20_feat, :roguish_finesse)
      class_feature('expert_rogue', 5, info: { increase: { skill_points: 1 } })
      class_feature('master_rogue', 9)
      subclass_feature('swashbuckler', 'expert_swashbuckler', 7, bonuses: { 'save_advantages.agi' => 1 })
      subclass_feature('swashbuckler', 'master_swashbuckler', 10)
      expect(pc.data.skill_points).to eq 9
      expect(pc.decorator.skills).to all(include(class_expertise: true, expertise: false))
      expect(pc.decorator.trades).to all(include(class_expertise: false))
      advance_to(pc, 6, subclass: 'swashbuckler')
      expect(pc.reload.data.skill_points).to eq 14
      expect(pc.decorator.save_advantages['agi']).to eq 0
      advance_to(pc, 7)
      expect(pc.decorator.save_advantages['agi']).to eq 1
      advance_to(pc, 10)
      expect(slugs).to include('master_rogue', 'master_swashbuckler')
    end
  end

  context 'for a Commander' do
    let(:main_class) { 'commander' }

    it 'keeps Call and Aura at expert level and grants only the selected subclass', :aggregate_failures do
      %w[commander_call commanding_aura].each do |slug|
        class_feature(slug)
        class_feature("expert_#{slug}", 5)
      end
      class_feature('master_commander', 9)
      class_feature('inspiring_presence', info: { retired: true })
      subclass_feature('warlord', 'offensive_tactics')
      subclass_feature('crusader', 'virtuous_vanguard')
      %w[crusader warlord].each { |owner| subclass_ranks(owner) }
      2.times { advance_to(pc, 10, subclass: 'warlord') }
      expect(slugs).to include('commander_call', 'commanding_aura', 'expert_commander_call', 'expert_commanding_aura')
      expect(slugs).to include('master_commander', 'offensive_tactics', 'expert_warlord', 'master_warlord')
      expect(slugs & %w[inspiring_presence virtuous_vanguard expert_crusader master_crusader]).to be_empty
      expect(slugs).to eq slugs.uniq
    end
  end

  context 'for a Berserker' do
    let(:main_class) { 'barbarian' }

    before do
      bonuses = { 'save_advantages.mig' => 1, 'save_advantages.agi' => 1, 'ad_base' => -5, 'melee_damage' => 1 }
      class_feature('rage', continious: true, bonuses: bonuses)
      subclass_feature('elemental_fury', 'raging_elements')
    end

    def create_elemental_fury_features
      class_feature('berserker', bonuses: { max_health: 4 })
      class_feature('expert_rage', 5, bonuses: { speed_modifier: 2, jump: 2 })
      class_feature('master_berserker', 9)
      subclass_feature('elemental_fury', 'elemental_affinity',
                       modifiers: { damages: { type: 'concat', value: %w[fire resist], requires_active: 'rage' } })
      subclass_ranks('elemental_fury')
    end

    it 'keeps Rage on advancement and applies expert bonuses once', :aggregate_failures do
      create_elemental_fury_features
      advance_to(pc, 5, subclass: 'elemental_fury')
      expect(slugs).to include('rage', 'expert_rage', 'berserker', 'raging_elements', 'elemental_affinity')
      sheet = pc.decorator
      expect(sheet.health['max']).to eq 17
      expect(sheet.speeds['ground']).to eq 7
      expect(sheet.jump).to eq 3
      change(healing: { amount: pc.decorator.health.fetch('max') })
      pc.feats.joins(:feat).find_by!(feats: { slug: 'rage' }).update!(active: true)
      raging = pc.reload.decorator
      expect(raging.attacks.first[:damage]).to eq 1
      expect(raging.save_advantages).to eq('mig' => 1, 'agi' => 1, 'int' => 0, 'cha' => 0)
      expect(raging.area_defense[:default]).to eq(sheet.area_defense[:default] - 5)
      expect(raging.damages.dig('fire', :multi)).to eq 1
      advance_to(pc, 10)
      expect(slugs).to include('master_berserker', 'expert_elemental_fury', 'master_elemental_fury')
    end

    it 'grants the two Spiritual Ward maneuver slots only to Spirit Guardians', :aggregate_failures do
      saves = %w[int cha death].to_h do |key|
        ["save_advantages.#{key}", { type: 'add', value: '1', requires_active: 'rage' }]
      end
      subclass_feature('spirit_guardian', 'ancestral_guardian', modifiers: saves)
      subclass_feature('spirit_guardian', 'ancestral_knowledge', bonuses: { maneuver_points: 2 })
      subclass_ranks('spirit_guardian', 'ancestral_guardian')
      advance_to(pc, 10, subclass: 'spirit_guardian')
      expect(slugs).to include('ancestral_guardian', 'ancestral_knowledge')
      expect(slugs).to include('expert_ancestral_guardian', 'master_ancestral_guardian')
      expect(slugs).not_to include('raging_elements')
      expect(pc.decorator.maneuver_points).to eq 9
      change(healing: { amount: pc.decorator.health.fetch('max') })
      pc.feats.joins(:feat).find_by!(feats: { slug: 'rage' }).update!(active: true)
      expect(pc.reload.decorator.save_advantages).to include('mig' => 1, 'agi' => 1, 'int' => 1, 'cha' => 1, 'death' => 1)
    end
  end
end
