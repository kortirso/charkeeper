# frozen_string_literal: true

describe CharactersContext::Dc20::UpdateCommand do
  include Dc20FeatureHelpers

  let(:pc) do
    CharactersContext::Dc20::CreateCommand.new.call(
      user: create(:user), name: 'Kei', main_class: main_class, default_ancestry: 'human'
    ).fetch(:result)
  end

  def advance(level, subclass=nil)
    described_class.new.call({ character: pc, level: level, subclass: subclass }.compact).fetch(:result)
  end

  def choose(slug, value)
    link = pc.reload.feats.joins(:feat).find_by!(feats: { slug: slug })
    CharactersContext::ChangeFeatCommand.new.call(character_feat: link, value: value)
  end

  def slugs
    pc.reload.feats.joins(:feat).pluck('feats.slug')
  end

  context 'for a cleric' do
    let(:main_class) { 'cleric' }

    def create_domains
      create(:dc20_feat, :divine_domain)
      class_feature('divine_blessing')
      class_feature('divine_omen')
      option('divine_domain', 'knowledge_domain')
      option('divine_domain', 'peace_domain', training: %w[shield heavy_armor], bonuses: { maneuver_points: 1, max_health: 1 })
      option('divine_domain', 'war_domain', training: %w[weapon])
      option('divine_domain', 'ancestral_domain')
    end

    it 'keeps domains optional, grants only chosen benefits and rejects invalid replacements', :aggregate_failures do
      create_domains
      expect(slugs).to include('divine_domain', 'divine_blessing', 'divine_omen')
      expect(slugs).not_to include('war_domain')
      choices = %w[knowledge_domain peace_domain]
      2.times { choose('divine_domain', choices) }
      expect(pc.reload.data.skill_points).to eq 10
      expect(pc.decorator.trades).to all(include(class_expertise: true))
      expect(pc.decorator.combat_expertise).to include('shield', 'heavy_armor')
      expect(pc.decorator.maneuver_points).to eq 1
      expect(pc.decorator.health['max']).to eq 6
      [choices + ['war_domain'], %w[war_domain war_domain], %w[extra_mana], %w[desert]].each do |bad|
        expect(choose('divine_domain', bad)).to have_key(:errors)
      end
      expect(pc.reload.data.selected_features['divine_domain']).to eq choices
      expect(pc.decorator.features.find { |item| item[:slug] == 'divine_domain' }[:value]).to eq choices
      choose('divine_domain', %w[ancestral_domain war_domain])
      expect(pc.reload.data.skill_points).to eq 6
      expect(pc.data.ancestry_points).to eq 2
      expect(pc.decorator.combat_expertise).to include('weapon')
      expect(slugs & choices).to be_empty
    end

    def create_magic_domains
      domains = %w[magic_domain magic_domain_2 magic_domain_3 divine_damage_expansion_domain extra_mana]
      create(:dc20_feat, :divine_domain, choices: domains)
      class_feature('divine_damage', choices: %w[fire])
      class_feature('master_cleric', 9)
      option('divine_domain', 'divine_damage_expansion_domain', bonuses: { spells: 1 })
      option('divine_domain', 'extra_mana', bonuses: { max_mana_points: 2 })
      domains.first(3).each do |slug|
        option('divine_domain', slug, info: { spell_choice: true }, bonuses: { spells: 1, max_mana_points: 1 })
      end
      subclass_feature('priest', 'sanctification', bonuses: { spells: 1 })
      subclass_ranks('priest')
    end

    it 'allows a third domain or extra mana at five and applies damage resistance only while selected', :aggregate_failures do
      create_magic_domains
      advance(5, 'priest')
      choose('divine_domain', %w[magic_domain divine_damage_expansion_domain extra_mana])
      choose('divine_damage', 'fire')
      choose('magic_domain', 'school_elemental')
      expect(pc.reload.decorator.spell_filter).to include('source' => 'divine', 'schools' => ['elemental'], 'tags' => ['fire'])
      expect(pc.reload.decorator.mana_points['max']).to eq 15
      expect(pc.decorator.spells).to eq 9
      expect(pc.decorator.damages.dig('fire', :multi)).to eq 1
      choose('divine_domain', %w[magic_domain magic_domain_2 magic_domain_3])
      expect(pc.reload.decorator.mana_points['max']).to eq 15
      expect(pc.decorator.spells).to eq 10
      expect(pc.decorator.damages).not_to have_key('fire')
      advance(10)
      expect(slugs).to include('sanctification', 'expert_priest', 'master_priest', 'master_cleric')
    end

    it 'grants the inquisitor features only at their levels', :aggregate_failures do
      %w[vanquish_heresy divine_interrogator].each { |slug| subclass_feature('inquisitor', slug) }
      subclass_ranks('inquisitor')
      advance(3, 'inquisitor')
      expect(slugs).to include('vanquish_heresy', 'divine_interrogator')
      expect(slugs).not_to include('expert_inquisitor')
      advance(10)
      expect(slugs).to include('expert_inquisitor', 'master_inquisitor')
    end
  end

  context 'for a hunter' do
    let(:main_class) { 'hunter' }

    def create_terrain_choices
      terrains = %w[coast grassland urban forest swamp desert tundra mountain]
      class_feature('favored terrain', choices: terrains, kind: 'many_from_list', info: { choice_limits: { 1 => 2, 5 => 3 } })
      option('favored terrain', 'coast', bonuses: { 'speeds.swim' => 0, 'breath' => 3 })
      option('favored terrain', 'grassland', bonuses: { speed_modifier: 2 })
      option('favored terrain', 'mountain', bonuses: { 'speeds.climb' => 0 })
      option('favored terrain', 'desert', resistances: %w[fire])
      option('favored terrain', 'tundra', resistances: %w[cold])
      class_feature('master_hunter', 9)
      subclass_feature('trapper', 'dynamic_traps')
      subclass_ranks('trapper')
    end

    it 'recalculates terrain bonuses and expands the selection at level five', :aggregate_failures do
      create_terrain_choices
      choose('favored terrain', %w[coast grassland])
      expect(pc.reload.decorator.speeds).to include('ground' => 7, 'swim' => 7)
      expect(pc.decorator.breath).to eq 4
      expect(choose('favored terrain', %w[urban forest swamp])).to have_key(:errors)
      advance(5, 'trapper')
      choose('favored terrain', %w[urban forest swamp])
      expect(pc.reload.data.skill_points).to eq 15
      expect(pc.data.trade_points).to eq 8
      expect(pc.decorator.speeds).not_to have_key('swim')
      choose('favored terrain', %w[desert tundra mountain])
      expect(pc.reload.data.skill_points).to eq 9
      expect(pc.data.trade_points).to eq 5
      expect(pc.decorator.damages.keys).to include('cold', 'fire')
      expect(pc.decorator.speeds['climb']).to eq 5
      advance(10)
      expect(slugs).to include('dynamic_traps', 'expert_trapper', 'master_trapper', 'master_hunter')
    end

    it 'learns two mixtures at three and two more at seven without activating them', :aggregate_failures do
      mixtures = %w[aberrant_tumor ooze_gel deathweed divine_water]
      subclass_feature('monster_slayer', 'monstrous_concoctions', choices: mixtures,
                                                                  kind: 'many_from_list',
                                                                  info: { choice_limits: { 3 => 2, 7 => 4 } })
      mixtures.each { |slug| option('monstrous_concoctions', slug, continious: true, resistances: %w[fire]) }
      subclass_ranks('monster_slayer')
      advance(3, 'monster_slayer')
      choices = %w[aberrant_tumor ooze_gel]
      choose('monstrous_concoctions', choices)
      expect(slugs).to include(*choices)
      expect(choose('monstrous_concoctions', choices + %w[deathweed])).to have_key(:errors)
      advance(7)
      choose('monstrous_concoctions', choices + %w[deathweed divine_water])
      expect(slugs).to include('expert_monster_slayer', 'deathweed', 'divine_water')
      expect(pc.decorator.damages).to be_empty
      advance(10)
      expect(slugs).to include('master_monster_slayer')
    end
  end

  context 'for a druid' do
    let(:main_class) { 'druid' }

    before { subclass_feature('phoenix', 'flames_of_rebirth', info: { feats: ['revivify'] }) }

    it 'teaches one wild speech and grants Phoenix resistance only while transformed', :aggregate_failures do
      create(:dc20_spell, slug: 'revivify')
      class_feature('druid_domain')
      class_feature('wild_form')
      class_feature('master_druid', 9)
      class_feature('nature_torrent', info: { retired: true })
      speech = %w[wild_speech_animals wild_speech_weather wild_speech_plants]
      class_feature('wild_speech', choices: speech)
      speech.each { |slug| option('wild_speech', slug) }
      subclass_ranks('phoenix')
      choose('wild_speech', 'wild_speech_animals')
      2.times { advance(3, 'phoenix') }
      expect(slugs).to include('druid_domain', 'wild_form', 'wild_speech_animals', 'flames_of_rebirth')
      expect(slugs & %w[nature_torrent wild_speech_weather wild_speech_plants]).to be_empty
      expect(slugs.count('revivify')).to eq 1
      expect(pc.decorator.damages).not_to have_key('fire')
      form = CharactersContext::Dc20::WildForms::CreateCommand.new.call(parent: pc, name: 'Firebird').fetch(:result)
      described_class.new.call(character: pc, wild_form: form.id)
      expect(pc.reload.decorator.damages.dig('fire', :multi)).to eq 1
      advance(10)
      expect(slugs).to include('expert_phoenix', 'master_phoenix', 'master_druid')
    end

    it 'grants Rampant Growth without Phoenix features', :aggregate_failures do
      %w[overgrowth seed_vault].each { |slug| subclass_feature('rampant_growth', slug) }
      subclass_ranks('rampant_growth')
      advance(10, 'rampant_growth')
      expect(slugs).to include('overgrowth', 'seed_vault', 'expert_rampant_growth', 'master_rampant_growth')
      expect(slugs).not_to include('flames_of_rebirth')
    end
  end
end
