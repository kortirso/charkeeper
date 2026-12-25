# frozen_string_literal: true

describe CharactersContext::Dc20::UpdateCommand do
  let(:pc) do
    CharactersContext::Dc20::CreateCommand.new.call(
      user: create(:user), name: 'Kei', main_class: main_class, default_ancestry: 'human'
    ).fetch(:result)
  end

  before { Dc20Catalog.load_feats }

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

    it 'keeps domains optional, grants only chosen benefits and rejects invalid replacements', :aggregate_failures do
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

    it 'allows a third domain or extra mana at five and applies damage resistance only while selected', :aggregate_failures do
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
      advance(3, 'inquisitor')
      expect(slugs).to include('vanquish_heresy', 'divine_interrogator')
      expect(slugs).not_to include('expert_inquisitor')
      advance(10)
      expect(slugs).to include('expert_inquisitor', 'master_inquisitor')
    end
  end

  context 'for a hunter' do
    let(:main_class) { 'hunter' }

    it 'recalculates terrain bonuses and expands the selection at level five', :aggregate_failures do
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

    it 'teaches one wild speech and grants Phoenix resistance only while transformed', :aggregate_failures do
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
      advance(10, 'rampant_growth')
      expect(slugs).to include('overgrowth', 'seed_vault', 'expert_rampant_growth', 'master_rampant_growth')
      expect(slugs).not_to include('flames_of_rebirth')
    end
  end
end
