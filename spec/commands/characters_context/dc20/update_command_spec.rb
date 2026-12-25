# frozen_string_literal: true

describe CharactersContext::Dc20::UpdateCommand do
  subject(:command_call) { instance.call(params) }

  let(:instance) { described_class.new }
  let!(:character) { create :dc20_character }
  let(:valid_params) do
    {
      character: Dc20::Character.find(character.id), level: 5
    }
  end

  context 'for valid params' do
    let(:params) { valid_params }

    it 'updates character and successfully serialize', :aggregate_failures do
      command_call

      json = Panko::Response.create do |response|
        { 'character' => response.serializer(command_call[:result], Dc20::CharacterSerializer) }
      end
      expect { JSON.parse(json.to_json) }.not_to raise_error
      expect(character.reload.data.level).to eq 5
    end
  end

  describe 'DC20 0.11' do
    let(:pc) { Dc20::Character.find(character.id) }
    let(:abilities) { { mig: 3, agi: 1, int: 2, cha: -2 } }

    it 'stores gold in whole units and rejects balances outside the wallet limits', :aggregate_failures do
      expect(pc.data.money).to eq 0
      instance.call(character: pc, money: 25)
      expect(pc.reload.data.money).to eq 25
      expect(instance.call(character: pc, money: -1)).to have_key(:errors)
      expect(instance.call(character: pc, money: 100_000_001)).to have_key(:errors)
      expect(pc.reload.data.money).to eq 25
      instance.call(character: pc, money: 0)
      expect(pc.reload.data.money).to eq 0
    end

    it 'loads the v2 catalog' do
      expect(Dc20::Character.config).to include('weaponStyles', 'itemTraits')
    end

    it 'applies Intelligence once, retaining conversions and later changes', :aggregate_failures do
      pc.update!(data: { main_class: 'bard', guide_step: 1 })
      expect(pc.data.skill_points).to eq 4
      instance.call(character: pc, skill_points: 3, trade_points: 5)
      instance.call(character: pc, abilities: abilities.merge(agi: -3))
      expect(pc.reload.data.guide_step).to eq 1
      2.times { instance.call(character: pc, abilities: abilities) }
      expect(pc.reload.data.guide_step).to be_nil
      expect(pc.data.skill_points).to eq 5
      instance.call(character: pc, abilities: abilities.merge(int: 3))
      expect(pc.reload.data.skill_points).to eq 6
      expect(pc.data.trade_points).to eq 5
    end

    it 'sets starting health and rest points only on initial allocation', :aggregate_failures do
      pc.update!(data: { main_class: 'bard', guide_step: 1, health: { current: 7, temp: 0 } })
      instance.call(character: pc, abilities: abilities)
      expect(pc.reload.data.health['current']).to eq 10
      expect(pc.data.rest_points['current']).to eq 10
      instance.call(character: pc, health: { current: 4, temp: 0 }, rest_points: { current: 2 })
      instance.call(character: pc, abilities: abilities)
      expect(pc.reload.data.health['current']).to eq 4
      expect(pc.data.rest_points['current']).to eq 2
    end

    it 'keeps free Common fluency separate from spendable language points', :aggregate_failures do
      pc.update!(data: { main_class: 'bard', language_levels: { common: 2 } })
      instance.call(character: pc, language_levels: { fey: 1 })
      expect(pc.reload.data.language_points).to eq 1
      expect(pc.data.language_levels).to eq('common' => 2, 'fey' => 1)
    end

    it 'reduces current HP only for new Doomed stacks', :aggregate_failures do
      pc.update!(data: { main_class: 'bard', health: { current: 7, temp: 2 } })
      [1, 3, 3, 1, 0].each { |value| instance.call(character: pc, conditions_v2: { doomed: value }) }
      expect(pc.reload.data.health).to eq('current' => 4, 'temp' => 2)
    end

    it 'adds exhaustion only when crossing into Death’s Door', :aggregate_failures do
      pc.update!(data: { main_class: 'bard', health: { current: 2, temp: 0 }, conditions_v2: { bleeding: 1 } })
      [0, 0, -1].each { |hp| instance.call(character: pc, health: { current: hp, temp: 0 }) }
      expect(pc.reload.data.conditions_v2).to eq('bleeding' => 1, 'exhaustion' => 1)
      instance.call(character: pc, healing: { amount: 3 })
      instance.call(character: pc, conditions_v2: pc.reload.data.conditions_v2.merge('doomed' => 2))
      expect(pc.reload.data.health['current']).to eq 0
      expect(pc.data.conditions_v2['exhaustion']).to eq 2
    end

    it 'deducts Doomed once before spending healing on Bleeding and caps kit healing', :aggregate_failures do
      pc.update!(data: {
        main_class: 'bard', abilities: abilities, health: { current: 1, temp: 2 },
        conditions_v2: { bleeding: 3, doomed: 1, invisible: 1 }
      })
      instance.call(character: pc, healing: { amount: 3, bleeding: 3 })
      expect(pc.reload.data.health).to eq('current' => 1, 'temp' => 2)
      expect(pc.data.conditions_v2['bleeding']).to eq 1
      instance.call(character: pc, healing: { amount: 12, bleeding: 2, survival_kit: true })
      expect(pc.reload.data.health['current']).to eq 5
      expect(pc.data.conditions_v2).to eq('doomed' => 1, 'invisible' => 1)
      instance.call(character: pc, healing: { amount: 4 })
      instance.call(character: pc, healing: { amount: 7, survival_kit: true })
      expect(pc.reload.data.health['current']).to eq 8
      expect(instance.call(character: pc, healing: { amount: -1 })).to have_key(:errors)
    end

    it 'retains unspent attribute points across partial updates', :aggregate_failures do
      pc.update!(data: { main_class: 'bard', guide_step: 1 })
      instance.call(character: pc, abilities: abilities.merge(agi: -1))
      expect(pc.reload.data.attribute_points).to eq 2
      instance.call(character: pc, abilities: abilities)
      expect(pc.reload.data.attribute_points).to eq 0
    end

    it 'uses permanent stats for skill points, saves and starting movement', :aggregate_failures do
      pc.update!(data: { main_class: 'bard', guide_step: 1 })
      stats = { mig: 2, agi: -2, int: 2, cha: 2 }
      2.times { instance.call(character: pc, abilities: stats, save_bonuses: { mig: 3, agi: 1 }) }
      expect(pc.reload.data.skill_points).to eq 6
      expect(pc.data.guide_step).to be_nil
      expect(pc.decorator.starting_movement).to eq 0
      expect(pc.decorator.save_points).to eq 0
      expect(pc.decorator.attribute_saves).to eq('mig' => 6, 'agi' => 0, 'int' => 3, 'cha' => 3)
      expect(instance.call(character: pc, save_bonuses: { mig: 4 })).to have_key(:errors)
      expect(pc.reload.data.save_bonuses).to eq('mig' => 3, 'agi' => 1, 'int' => 0, 'cha' => 0)
    end

    it 'keeps the existing balance on old sheets without a guide step', :aggregate_failures do
      pc.update!(data: { main_class: 'bard', abilities: abilities, skill_points: 1 })
      instance.call(character: pc, abilities: abilities)
      expect(pc.reload.data.skill_points).to eq 1
      instance.call(character: pc, abilities: abilities.merge(int: 3))
      expect(pc.reload.data.skill_points).to eq 2
    end

    it 'applies negative starting Intelligence', :aggregate_failures do
      pc.update!(data: { main_class: 'bard', guide_step: 1 })
      instance.call(character: pc, abilities: abilities.merge(int: -1))
      expect(pc.reload.data.skill_points).to eq 3
      expect(pc.data.guide_step).to be_nil
    end

    it 'grants only the new levels, including Prestige rewards', :aggregate_failures do
      pc.update!(data: { main_class: 'bard', level: 1 })
      instance.call(character: pc, level: 4)
      expect(pc.reload.data.ancestry_points).to eq 0
      2.times { instance.call(character: pc, level: 5) }
      expect(pc.reload.data.ancestry_points).to eq 2
      expect(pc.data.path_points).to eq 2
      expect(pc.data.skill_points).to eq 7
      instance.call(character: pc, level: 20)
      expect(pc.reload.data.ancestry_points).to eq 2
      expect(pc.data.path_points).to eq 14
      expect(pc.data.talent_points).to eq 12
      expect(pc.data.epic_boon_points).to eq 2
    end

    it 'preserves overspent ancestry choices on a legacy level eight sheet', :aggregate_failures do
      legacy = { 'human' => %w[attribute_increase skill_increase] }
      pc.update!(data: { main_class: 'bard', level: 8, ancestry_feats: legacy, ancestry_points: -2 })
      [8, 9, 10].each { |level| instance.call(character: pc, level: level).fetch(:result) }
      expect(pc.reload.data.ancestry_feats).to eq legacy
      expect(pc.data.ancestry_points).to eq(-2)
    end

    it 'checks the persisted level before accepting an update', :aggregate_failures do
      stale = Dc20::Character.find(pc.id)
      instance.call(character: pc, level: 6)
      expect(instance.call(character: stale, level: 5)).to have_key(:errors)
      expect(pc.reload.data.level).to eq 6
      points = pc.data.skill_points
      expect(instance.call(character: stale, level: 6)).to have_key(:result)
      expect(pc.reload.data.skill_points).to eq points
    end

    it 'checks Save Point limits against the new Charisma and keeps choices on errors', :aggregate_failures do
      instance.call(character: pc, save_bonuses: { agi: 3 })
      [{ agi: 4 }, { agi: -1 }, { int: 1, mig: 3 }, { prime: 1 }, { cha: 0.5 }].each do |bonuses|
        expect(instance.call(character: pc, save_bonuses: bonuses)).to have_key(:errors)
      end
      expect(instance.call(character: pc, abilities: abilities)).to have_key(:errors)
      expect(pc.reload.data.save_bonuses['agi']).to eq 3
      expect(instance.call(character: pc, abilities: abilities, save_bonuses: {})).to have_key(:result)
      expect(pc.reload.data.save_bonuses.values.sum).to eq 0
    end

    context 'with a pre-0.11 sheet' do
      before do
        pc.update!(data: {
          main_class: 'bard', skill_points: 0, skill_levels: { animal: 1, trickery: 1, medicine: 2, stealth: 1 },
          skill_expertise: %w[medicine], trade_knowledge: { medicine: 'cha' }, trade_levels: { medicine: 1 },
          conditions_v2: { invisible: 1, bleeding: 2 }
        })
      end

      it 'keeps existing data and balances when editing other fields', :aggregate_failures do
        instance.call(character: pc, name: 'New name')
        expect(pc.reload.name).to eq 'New name'
        expect(pc.data.skill_points).to eq 0
        expect(pc.data.skill_expertise_points).to eq 0
        expect(pc.data.skill_levels).to include('medicine' => 2)
        expect(pc.data.skill_expertise).to eq %w[medicine]
        expect(pc.data.conditions_v2).to eq('invisible' => 1, 'bleeding' => 2)
        expect(pc.decorator.skills.pluck(:slug)).to match_array(
          %w[acrobatics athletics awareness influence insight intimidation investigation stealth survival]
        )
        expect(pc.decorator.trades.pluck(:slug)).to match_array(%w[arcana history nature occultism religion medicine])
      end

      it 'uses the usual rank difference when the skill list is replaced', :aggregate_failures do
        2.times { instance.call(character: pc, skill_levels: { stealth: 1 }, skill_expertise: []) }
        expect(pc.reload.data.skill_points).to eq 4
        expect(pc.data.skill_expertise_points).to eq 1
        expect(pc.data.trade_levels).to eq('medicine' => 1)
        expect(pc.data.trade_knowledge).to eq('medicine' => 'cha')
      end
    end
  end
end
