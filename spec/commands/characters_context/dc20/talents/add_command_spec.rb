# frozen_string_literal: true

describe CharactersContext::Dc20::Talents::AddCommand do
  include Dc20FeatureHelpers

  subject(:command) { described_class.new }

  let(:novice) { create(:dc20_talent, :novice_multiclass) }
  let(:character) do
    pc = Dc20::Character.find(create(:dc20_character).id)
    pc.data.talent_points = 2
    pc.save!
    pc
  end

  it 'rejects a retired multiclass feature even when requested directly', :aggregate_failures do
    retired = class_feature('battlecry', origin_value: 'commander', info: { retired: true })
    expect(command.call(character: character, talent: novice, feat: retired)).to have_key(:errors)
    expect(character.reload.feats).to be_empty
  end

  it 'offers whole class features and applies only their selected options when multiclassing', :aggregate_failures do
    domain = create(:dc20_feat, :divine_domain)
    peace = option('divine_domain', 'peace_domain')
    expect(command.call(character: character, talent: novice, feat: peace)).to have_key(:errors)
    expect(command.call(character: character, talent: novice, feat: domain)).to have_key(:result)

    update = CharactersContext::Dc20::UpdateCommand.new
    update.call(character: character, level: 5)
    expect(update.call(character: character, selected_features: { divine_domain: ['extra_mana'] })).to have_key(:errors)
    update.call(character: character, selected_features: { divine_domain: ['peace_domain'] })
    expect(character.feats.exists?(feat: peace)).to be true
    update.call(character: character, selected_features: { divine_domain: [] })
    expect(character.feats.exists?(feat: peace)).to be false
    expect(character.feats.exists?(feat: domain)).to be true
    expect(character.reload.data.classes['cleric']).to eq 1
  end

  it 'allows Grit only once and restores the spent points on a long rest', :aggregate_failures do
    talent = create(:dc20_talent, slug: 'grit', bonuses: { max_grit_points: 'level' },
                                  info: { rewrite: { grit_points: { current: 4 } } })
    expect(character.decorator.grit_points['max']).to eq 0
    command.call(character: character, talent: talent)
    expect(character.reload.decorator.grit_points).to eq('current' => 4, 'max' => 4)
    character.data.grit_points = { 'current' => 1 }
    character.save!
    expect(command.call(character: character, talent: talent)).to have_key(:errors)
    expect(character.reload.data.grit_points['current']).to eq 1
    CharactersContext::Dc20::Rest::PerformCommand.new.call(character: character, value: 'complete_long')
    expect(character.reload.data.grit_points['current']).to eq 4
  end

  it 'grants Healthy at level six and keeps the separate wild form feature', :aggregate_failures do
    form = create(:dc20_wild_trait, slug: 'healthy')
    talent = create(:dc20_talent, slug: 'talent_healthy', level: 6, bonuses: { max_health: 'level' })
    expect(command.call(character: character, talent: talent)).to have_key(:errors)
    character.data.level = 6
    character.save!
    maximum = character.decorator.health['max']
    command.call(character: character, talent: talent)
    expect(character.reload.decorator.health['max']).to eq(maximum + 6)
    expect(form.reload.modifiers).to be_empty
    expect(form.info.fetch('price')).to eq 1
  end

  def learn(talent, **)
    command.call(character: character, talent: talent, **)
  end

  def advance(**)
    CharactersContext::Dc20::UpdateCommand.new.call(character: character, **)
  end

  def multiclass(slug)
    learn(novice, feat: Dc20::Feat.find_by!(slug: slug), additional: true)
  end

  it 'records both choices per purchase and never replays old increases', :aggregate_failures do
    origin_increase = create(:dc20_talent, :origin_increase)
    grit = create(:dc20_talent, slug: 'grit')
    retired = create(:dc20_talent, slug: 'attribute_increase', info: { retired: true })
    expect(learn(origin_increase, picks: ['skill'])).to have_key(:errors)
    expect(learn(origin_increase, picks: %w[skill trade])).to have_key(:errors)
    expect(learn(origin_increase, picks: %w[skill skill])).to have_key(:result)
    expect(learn(origin_increase, picks: %w[attribute ancestry])).to have_key(:result)
    expect(learn(grit)).to have_key(:errors)
    expect(learn(retired, additional: true)).to have_key(:errors)
    expect(character.reload.data.skill_points).to eq 12
    expect(character.data.attribute_points).to eq 13
    expect(character.data.ancestry_points).to eq 2
    expect(character.data.talent_choices.pluck('picks')).to eq [%w[skill skill], %w[attribute ancestry]]
  end

  it 'adds a source or up to three distinct schools per rank of Spell Scholar', :aggregate_failures do
    scholar = create(:dc20_talent, :spell_scholar)
    expect(learn(scholar, picks: %w[divine invocation])).to have_key(:errors)
    expect(learn(scholar, picks: %w[invocation invocation])).to have_key(:errors)
    expect(learn(scholar, picks: %w[arcane])).to have_key(:result)
    expect(learn(scholar, picks: %w[invocation elemental nullification])).to have_key(:result)
    expect(learn(scholar, picks: %w[primal], additional: true)).to have_key(:errors)
    sheet = character.reload.decorator
    expect(sheet.spells).to eq 8
    expect(sheet.spell_filter['extra_sources']).to eq %w[arcane]
    expect(sheet.spell_filter['bonus_schools']).to eq %w[invocation elemental nullification]
    expect(sheet.combat_expertise).to include('focuses')
    expect(Dc20Context::TalentRules.new(character)).not_to be_eligible(scholar)
  end

  it 'counts repeated expansion modifiers but creates one link', :aggregate_failures do
    expansion = create(:dc20_talent, slug: 'martial_expansion', info: { multiple: true },
                                     bonuses: { max_health: 1, max_stamina_points: 1, maneuver_points: 1 })
    before = character.decorator
    2.times { expect(learn(expansion)).to have_key(:result) }
    sheet = character.reload.decorator
    expect(sheet.health['max']).to eq before.health['max'] + 2
    expect(sheet.stamina_points['max']).to eq before.stamina_points['max'] + 2
    expect(sheet.maneuver_points).to eq before.maneuver_points + 2
    expect(sheet.features.pluck(:slug).count('martial_expansion')).to eq 1
  end

  def create_monk_features
    create(:dc20_feat, :monk_stance)
    class_feature('expert_monk', 5, origin_value: 'monk')
    class_feature('master_monk', 9, origin_value: 'monk')
    subclass_feature('astral_self', 'astral_awakening')
    subclass_ranks('astral_self', 'mystic_soul')
    subclass_feature('shifting_tide', 'expert_shifting_tide', 7)
  end

  it 'requires the corresponding feature and keeps subclass ranks after a refresh', :aggregate_failures do
    create_monk_features
    expanded_stances = create(:dc20_talent, slug: 'expanded_stances', origin_value: 'monk',
                                            info: { required_features: ['monk_stance'] })
    expect(learn(expanded_stances)).to have_key(:errors)
    expect(multiclass('monk_stance')).to have_key(:result)
    expect(multiclass('astral_awakening')).to have_key(:errors)
    expect(multiclass('monk_stance')).to have_key(:errors)
    advance_to(character, 6)
    expect(multiclass('expert_monk')).to have_key(:result)
    expect(multiclass('astral_awakening')).to have_key(:result)
    expect(multiclass('expert_mystic_soul')).to have_key(:errors)
    advance_to(character, 8)
    expect(multiclass('expert_mystic_soul')).to have_key(:result)
    expect(multiclass('expert_shifting_tide')).to have_key(:errors)
    expect(multiclass('master_monk')).to have_key(:errors)
    advance_to(character, 11)
    expect(multiclass('master_monk')).to have_key(:result)
    expect(multiclass('master_mystic_soul')).to have_key(:result)
    advance_to(character, 12)
    expect(character.reload.decorator.features.pluck(:slug)).to include('astral_awakening', 'master_mystic_soul')
  end

  it 'spends Paragon choices independently and grants Jack of one Trade only once', :aggregate_failures do
    stance = create(:dc20_feat, :monk_stance)
    expanded_stances = create(:dc20_talent, slug: 'expanded_stances', origin_value: 'monk')
    grit = create(:dc20_talent, slug: 'grit')
    expansion = create(:dc20_talent, slug: 'martial_expansion')
    subclass_feature('paragon', 'adept_paragon')
    subclass_ranks('paragon')
    2.times { advance(subclass: 'paragon') }
    expect(character.reload.data.trade_points).to eq 4
    expect(character.decorator(simple: true).remaining_paragon).to eq 1
    expect(learn(novice, feat: stance, paragon: true)).to have_key(:errors)
    multiclass('monk_stance')
    expect(learn(expanded_stances, paragon: true)).to have_key(:errors)
    expect(learn(grit, paragon: true)).to have_key(:result)
    expect(learn(expansion, paragon: true)).to have_key(:errors)
    expect(character.reload.decorator(simple: true).remaining_talents).to eq 2
    advance_to(character, 10)
    expect(character.reload.decorator(simple: true).remaining_paragon).to eq 2
    expect(character.decorator.features.pluck(:slug)).to include('adept_paragon', 'expert_paragon', 'master_paragon')
  end

  it 'checks class requirements, expands feature choices and validates the limit on save', :aggregate_failures do
    create(:dc20_feat, :divine_domain, choices: %w[war_domain grave_domain life_domain death_domain light_domain peace_domain])
    expanded_order = create(:dc20_talent, slug: 'expanded_order', origin_value: 'cleric', choices: %w[one two],
                                          info: { selection: 'single', multiple: true, choice_bonus: { divine_domain: 1 } },
                                          modifiers: { max_mana_points: { type: 'add', value: '2', requires_pick: 'one' } })
    multiclass('divine_domain')
    expect(learn(expanded_order, picks: ['one'])).to have_key(:result)
    expect(learn(expanded_order, picks: ['two'])).to have_key(:result)
    sheet = character.reload.decorator
    expect(sheet.features.find { |item| item[:slug] == 'divine_domain' }[:max_selected]).to eq 5
    expect(sheet.mana_points['max']).to eq 2
    options = %w[war_domain grave_domain life_domain death_domain light_domain]
    expect(advance(selected_features: { divine_domain: options })).to have_key(:result)
    expect(advance(selected_features: { divine_domain: options + ['peace_domain'] })).to have_key(:errors)
  end

  it 'keeps schools from expansions distinct from the original signature school', :aggregate_failures do
    schools = %w[elemental invocation enchantment]
    class_feature('spell_school_initiate', origin_value: 'wizard', choices: schools)
    expanded_spell_school = create(:dc20_talent, slug: 'expanded_spell_school', origin_value: 'wizard', choices: schools,
                                                 info: { selection: 'single', multiple: true })
    multiclass('spell_school_initiate')
    expect(advance(selected_features: { spell_school_initiate: 'elemental' })).to have_key(:result)
    expect(learn(expanded_spell_school, picks: ['elemental'])).to have_key(:errors)
    expect(learn(expanded_spell_school, picks: ['invocation'])).to have_key(:result)
    expect(learn(expanded_spell_school, picks: ['invocation'])).to have_key(:errors)
    expect(advance(selected_features: { spell_school_initiate: 'invocation' })).to have_key(:errors)
    school = character.reload.decorator.features.find { |item| item[:slug] == 'spell_school_initiate' }
    expect(school[:options]).not_to have_key('invocation')
    expect(school[:options]).to have_key('elemental')
  end

  it 'keeps the original and additional pact boons when improving one twice', :aggregate_failures do
    class_feature('pact_boon', origin_value: 'warlock', choices: %w[pact_spell pact_armor])
    %w[pact_spell pact_armor].each { |slug| option('pact_boon', slug) }
    class_feature('improved_pact_spell', origin_value: 'warlock', bonuses: { max_health: 3 },
                                         conditions: { level: 5, choice: 'pact_boon', selected_feature: 'pact_spell' })
    expanded_boon = create(:dc20_talent, slug: 'expanded_boon', origin_value: 'warlock',
                                         choices: %w[pact_armor improve_pact_spell],
                                         info: { selection: 'single', multiple: true })
    multiclass('pact_boon')
    advance(selected_features: { pact_boon: 'pact_spell' })
    expect(learn(expanded_boon, picks: ['pact_armor'])).to have_key(:result)
    expect(learn(expanded_boon, picks: ['improve_pact_spell'])).to have_key(:errors)
    advance_to(character, 6)
    before = character.reload.decorator.health['max']
    2.times { expect(learn(expanded_boon, picks: ['improve_pact_spell'], additional: true)).to have_key(:result) }
    expect(character.reload.decorator(simple: true).pact_boons).to match_array(%w[pact_spell pact_armor])
    expect(character.decorator.health['max']).to eq before + 6
    expect(character.decorator.features.pluck(:slug)).to include('pact_spell', 'pact_armor', 'improved_pact_spell')
  end

  it 'expands only the wild form mana and reduced cost limits', :aggregate_failures do
    class_feature('wild_form', origin_value: 'druid')
    create(:dc20_wild_trait, slug: 'healthy')
    wild_form_expansion = create(:dc20_talent, slug: 'wild_form_expansion', origin_value: 'druid',
                                               bonuses: { wild_mana_bonus: 1, wild_discount_bonus: 1 })
    multiclass('wild_form')
    expect(learn(wild_form_expansion)).to have_key(:result)
    expect(character.reload.decorator.mana_spend_limit).to eq 2
    create_form = CharactersContext::Dc20::WildForms::CreateCommand.new
    form = create_form.call(parent: character, name: 'Bear', additional_mana: 2, ancestry_features: { healthy: 5 }).fetch(:result)
    expect(form.data.requires_discount).to be true
    expect(advance(wild_form: form.id)).to have_key(:errors)
    character.data.mana_points = { 'current' => 2 }
    character.save!
    expect(advance(wild_form: form.id, reduced_cost: true)).to have_key(:result)
    expect(character.reload.decorator.wild_form_limits).to eq('mana' => 3, 'extra_traits' => 1)
  end

  it 'recalculates the path balance and grants a first spell list only once', :aggregate_failures do
    character.data.path_points = 2
    character.save!
    first = { martial: 0, spellcaster: 1 }
    expect(advance(paths: first, spell_class: 'barbarian')).to have_key(:errors)
    expect(advance(paths: first, spell_class: 'bard', path_points: 99)).to have_key(:result)
    expect(character.reload.data.path_points).to eq 1
    expect(character.decorator.spells).to eq 2
    expect(character.decorator.spell_filter['schools']).to eq %w[enchantment]
    expect(advance(paths: { martial: 1, spellcaster: 0 })).to have_key(:errors)
    expect(advance(paths: { martial: 0, spellcaster: 2 })).to have_key(:result)
    expect(character.reload.decorator.spells).to eq 3
    expect(character.decorator.mana_points['max']).to eq 6
    expect(advance(paths: { martial: 1, spellcaster: 2 })).to have_key(:errors)
  end
end
