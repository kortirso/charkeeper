# frozen_string_literal: true

describe CharactersContext::Dc20::Talents::AddCommand do
  subject(:command) { described_class.new }

  before { Dc20Catalog.load_feats }

  let(:character) do
    pc = Dc20::Character.find(create(:dc20_character).id)
    pc.data.talent_points = 2
    pc.save!
    pc
  end

  it 'rejects a retired multiclass feature even when requested directly', :aggregate_failures do
    talent = Dc20::Feat.find_by!(slug: 'novice_multiclass')
    retired = Dc20::Feat.find_by!(slug: 'battlecry')
    expect(command.call(character: character, talent: talent, feat: retired)).to have_key(:errors)
    expect(character.reload.feats).to be_empty
  end

  it 'offers whole class features and applies only their selected options when multiclassing', :aggregate_failures do
    talent = Dc20::Feat.find_by!(slug: 'novice_multiclass')
    domain = Dc20::Feat.class_features.find_by!(slug: 'divine_domain')
    peace = Dc20::Feat.find_by!(slug: 'peace_domain')
    expect(command.call(character: character, talent: talent, feat: peace)).to have_key(:errors)
    expect(command.call(character: character, talent: talent, feat: domain)).to have_key(:result)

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
    talent = Dc20::Feat.find_by!(slug: 'grit')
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
    form = Dc20::Feat.find_by!(slug: 'healthy', origin: 'wild_form')
    talent = Dc20::Feat.find_by!(slug: 'talent_healthy')
    expect(command.call(character: character, talent: talent)).to have_key(:errors)
    character.data.level = 6
    character.save!
    maximum = character.decorator.health['max']
    command.call(character: character, talent: talent)
    expect(character.reload.decorator.health['max']).to eq(maximum + 6)
    expect(form.reload.modifiers).to be_empty
    expect(form.info.fetch('price')).to eq 1
  end

  def learn(slug, **)
    talent = Dc20::Feat.find_by!(origin: 'talent', slug: slug)
    command.call(character: character, talent: talent, **)
  end

  def advance(**)
    CharactersContext::Dc20::UpdateCommand.new.call(character: character, **)
  end

  def multiclass(slug)
    learn('novice_multiclass', feat: Dc20::Feat.find_by!(slug: slug), additional: true)
  end

  it 'records both choices per purchase and never replays old increases', :aggregate_failures do
    expect(learn('origin_increase', picks: ['skill'])).to have_key(:errors)
    expect(learn('origin_increase', picks: %w[skill trade])).to have_key(:errors)
    expect(learn('origin_increase', picks: %w[skill skill])).to have_key(:result)
    expect(learn('origin_increase', picks: %w[attribute ancestry])).to have_key(:result)
    expect(learn('grit')).to have_key(:errors)
    expect(learn('attribute_increase', additional: true)).to have_key(:errors)
    expect(character.reload.data.skill_points).to eq 12
    expect(character.data.attribute_points).to eq 13
    expect(character.data.ancestry_points).to eq 2
    expect(character.data.talent_choices.pluck('picks')).to eq [%w[skill skill], %w[attribute ancestry]]
  end

  it 'adds a source or up to three distinct schools per rank of Spell Scholar', :aggregate_failures do
    expect(learn('spell_scholar', picks: %w[divine invocation])).to have_key(:errors)
    expect(learn('spell_scholar', picks: %w[invocation invocation])).to have_key(:errors)
    expect(learn('spell_scholar', picks: %w[arcane])).to have_key(:result)
    expect(learn('spell_scholar', picks: %w[invocation elemental nullification])).to have_key(:result)
    expect(learn('spell_scholar', picks: %w[primal], additional: true)).to have_key(:errors)
    sheet = character.reload.decorator
    expect(sheet.spells).to eq 8
    expect(sheet.spell_filter['extra_sources']).to eq %w[arcane]
    expect(sheet.spell_filter['bonus_schools']).to eq %w[invocation elemental nullification]
    expect(sheet.combat_expertise).to include('focuses')
    expect(Dc20::TalentRules.new(character)).not_to be_eligible(Dc20::Feat.find_by!(slug: 'spell_scholar'))
  end

  it 'counts repeated expansion modifiers but creates one link', :aggregate_failures do
    before = character.decorator
    2.times { expect(learn('martial_expansion')).to have_key(:result) }
    sheet = character.reload.decorator
    expect(sheet.health['max']).to eq before.health['max'] + 2
    expect(sheet.stamina_points['max']).to eq before.stamina_points['max'] + 2
    expect(sheet.maneuver_points).to eq before.maneuver_points + 2
    expect(sheet.features.pluck(:slug).count('martial_expansion')).to eq 1
  end

  it 'requires the corresponding feature and keeps subclass ranks after a refresh', :aggregate_failures do
    expect(learn('expanded_stances')).to have_key(:errors)
    expect(multiclass('monk_stance')).to have_key(:result)
    expect(multiclass('astral_awakening')).to have_key(:errors)
    expect(multiclass('monk_stance')).to have_key(:errors)
    advance(level: 6)
    expect(multiclass('expert_monk')).to have_key(:result)
    expect(multiclass('astral_awakening')).to have_key(:result)
    expect(multiclass('expert_mystic_soul')).to have_key(:errors)
    advance(level: 8)
    expect(multiclass('expert_mystic_soul')).to have_key(:result)
    expect(multiclass('expert_shifting_tide')).to have_key(:errors)
    expect(multiclass('master_monk')).to have_key(:errors)
    advance(level: 11)
    expect(multiclass('master_monk')).to have_key(:result)
    expect(multiclass('master_mystic_soul')).to have_key(:result)
    advance(level: 12)
    expect(character.reload.decorator.features.pluck(:slug)).to include('astral_awakening', 'master_mystic_soul')
  end

  it 'spends Paragon choices independently and grants Jack of one Trade only once', :aggregate_failures do
    2.times { advance(subclass: 'paragon') }
    expect(character.reload.data.trade_points).to eq 4
    expect(character.data.remaining_paragon).to eq 1
    expect(learn('novice_multiclass', feat: Dc20::Feat.find_by!(slug: 'monk_stance'), paragon: true)).to have_key(:errors)
    multiclass('monk_stance')
    expect(learn('expanded_stances', paragon: true)).to have_key(:errors)
    expect(learn('grit', paragon: true)).to have_key(:result)
    expect(learn('martial_expansion', paragon: true)).to have_key(:errors)
    expect(character.reload.data.remaining_talents).to eq 2
    advance(level: 10)
    expect(character.reload.data.remaining_paragon).to eq 2
    expect(character.decorator.features.pluck(:slug)).to include('adept_paragon', 'expert_paragon', 'master_paragon')
  end

  it 'checks class requirements, expands feature choices and validates the limit on save', :aggregate_failures do
    multiclass('divine_domain')
    expect(learn('expanded_order', picks: ['one'])).to have_key(:result)
    expect(learn('expanded_order', picks: ['two'])).to have_key(:result)
    sheet = character.reload.decorator
    expect(sheet.features.find { |item| item[:slug] == 'divine_domain' }[:max_selected]).to eq 5
    expect(sheet.mana_points['max']).to eq 2
    options = %w[war_domain grave_domain life_domain death_domain light_domain]
    expect(advance(selected_features: { divine_domain: options })).to have_key(:result)
    expect(advance(selected_features: { divine_domain: options + ['peace_domain'] })).to have_key(:errors)
  end

  it 'keeps schools from expansions distinct from the original signature school', :aggregate_failures do
    multiclass('spell_school_initiate')
    expect(advance(selected_features: { spell_school_initiate: 'elemental' })).to have_key(:result)
    expect(learn('expanded_spell_school', picks: ['elemental'])).to have_key(:errors)
    expect(learn('expanded_spell_school', picks: ['invocation'])).to have_key(:result)
    expect(learn('expanded_spell_school', picks: ['invocation'])).to have_key(:errors)
    expect(advance(selected_features: { spell_school_initiate: 'invocation' })).to have_key(:errors)
    school = character.reload.decorator.features.find { |item| item[:slug] == 'spell_school_initiate' }
    expect(school[:options]).not_to have_key('invocation')
    expect(school[:options]).to have_key('elemental')
  end

  it 'keeps the original and additional pact boons when improving one twice', :aggregate_failures do
    multiclass('pact_boon')
    advance(selected_features: { pact_boon: 'pact_spell' })
    expect(learn('expanded_boon', picks: ['pact_armor'])).to have_key(:result)
    expect(learn('expanded_boon', picks: ['improve_pact_spell'])).to have_key(:errors)
    advance(level: 6)
    before = character.reload.decorator.health['max']
    2.times { expect(learn('expanded_boon', picks: ['improve_pact_spell'], additional: true)).to have_key(:result) }
    expect(character.reload.data.pact_boons).to match_array(%w[pact_spell pact_armor])
    expect(character.decorator.health['max']).to eq before + 6
    expect(character.decorator.features.pluck(:slug)).to include('pact_spell', 'pact_armor', 'improved_pact_spell')
  end

  it 'expands only the wild form mana and reduced cost limits', :aggregate_failures do
    multiclass('wild_form')
    expect(learn('wild_form_expansion')).to have_key(:result)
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
