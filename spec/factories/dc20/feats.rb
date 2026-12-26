# frozen_string_literal: true

FactoryBot.define do
  factory :dc20_feat, class: 'Dc20::Feat' do
    transient do
      level { 1 }
      choices { [] }
      bonuses { {} }
      training { [] }
      resistances { [] }
    end

    sequence(:slug) { |i| "feature_#{i}" }
    title { { en: slug.titleize } }
    description { { en: "Test description for #{slug}" } }
    origin { 'class' }
    conditions { { level: level } }
    kind { choices.empty? ? 'static' : 'one_from_list' }
    options { choices.index_with { |key| { en: key.titleize } } if choices.any? }
    modifiers do
      effects = bonuses.transform_values { |value| { type: 'add', value: value.to_s } }
      effects[:combat_expertise] = { type: 'flat_concat', value: training } if training.any?
      effects[:damages] = { type: 'concat', value: resistances.map { |type| [type, 'resist'] } } if resistances.any?
      effects
    end

    factory :dc20_option do
      transient do
        parent_slug { nil }
      end

      origin { 'class_additional' }
      conditions { { level: level, choice: parent_slug, selected_feature: slug } }

      trait :stance do
        parent_slug { 'monk_stance' }
        continious { true }
        info { { activation_group: 'stance' } }
      end
    end

    factory :dc20_ancestry_feat do
      transient do
        cost { 1 }
      end

      origin { 'ancestry' }
      info { { price: cost } }

      trait :natural_weapon do
        slug { 'natural_weapon' }
        title { { en: 'Natural Weapons' } }
        origin_value { 'finborn' }
        kind { 'one_from_list' }
        info { { price: 1, weapon_choice: true, ancestries: %w[finborn furborn] } }
      end

      trait :multi_attack do
        slug { 'multi_attack' }
        title { { en: 'Multi-Attack' } }
        origin_value { 'finborn' }
        info { { price: 2, requires: 'natural_weapon' } }
      end

      trait :ink_spray do
        slug { 'ink_spray' }
        origin_value { 'finborn' }
        cost { 2 }
      end
    end

    factory :dc20_wild_trait do
      origin { 'wild_form' }
      info { { price: 1, multiple: true } }
    end

    factory :dc20_maneuver do
      origin { 'maneuver' }
      origin_value { 'utility' }
      price { { ap: 1 } }
    end

    factory :dc20_spell do
      origin { 'spell' }
      origin_value { 'arcane' }
      origin_values { [] }
      info { { school: 'invocation' } }
    end

    factory :dc20_boon do
      origin { 'epic_boon' }
      level { 15 }

      trait :archmage do
        slug { 'archmage' }
        bonuses { { max_mana_points: 5, mana_spend_limit: 1 } }
      end

      trait :warmaster do
        slug { 'warmaster' }
        bonuses { { max_stamina_points: 2, stamina_spend_limit: 2 } }
      end

      trait :epic_potential do
        slug { 'epic_potential' }
        info { { increase: { attribute_limit_bonus: 1, attribute_points: 1 } } }
      end

      trait :transcendent do
        slug { 'transcendent' }
        modifiers do
          {
            'attribute_saves.agi' => { type: 'add', value: '2' },
            'death_save_bonus' => { type: 'add', value: '2' },
            'condition_immunities' => { type: 'flat_concat', value: ['doomed'] },
            'damages' => { type: 'concat', value: %w[mystical resist] }
          }
        end
      end

      trait :sea_lord do
        slug { 'sea_lord' }
        bonuses { { 'speeds.swim' => 10 } }
        resistances { %w[bludge cold] }
      end

      trait :ghost_walk do
        slug { 'ghost_walk' }
        resistances { %w[physical] }
        continious { true }
      end

      trait :perfect_senses do
        slug { 'perfect_senses' }
        bonuses { { 'visions.true' => 10 } }
      end

      trait :epic_talent do
        slug { 'epic_talent' }
        info { { multiple: true } }
        options { { ancestry: { en: '+2 ancestry points' }, skill: { en: '+4 skill points' } } }
      end
    end

    factory :dc20_talent do
      origin { 'talent' }
      origin_value { 'general' }

      trait :novice_multiclass do
        slug { 'novice_multiclass' }
        origin_value { 'multiclass' }
        info { { multiple: true } }
      end

      trait :origin_increase do
        slug { 'origin_increase' }
        info { { multiple: true, selection: 'pair' } }
        options { { attribute: { en: '+1 attribute' }, ancestry: { en: '+2 ancestry' }, skill: { en: '+4 skill points' } } }
      end

      trait :spell_scholar do
        slug { 'spell_scholar' }
        choices { %w[arcane divine primal invocation elemental nullification] }
        info { { multiple: true, max: 2, selection: 'scholar' } }
        bonuses { { spells: 4 } }
        training { %w[focuses] }
      end
    end

    trait :divine_domain do
      slug { 'divine_domain' }
      origin { 'class_additional' }
      origin_value { 'cleric' }
      kind { 'many_from_list' }
      info { { choice_limits: { 1 => 2, 5 => 3 }, option_levels: { extra_mana: 5 } } }
      choices { %w[knowledge_domain peace_domain war_domain ancestral_domain extra_mana] }
      options { choices.index_with { |key| { en: key.delete_suffix('_domain').humanize } } }
    end

    trait :monk_stance do
      slug { 'monk_stance' }
      origin_value { 'monk' }
      kind { 'many_from_list' }
      choices { %w[gazelle_stance turtle_stance] }
      info { { choice_limits: { 1 => 2, 5 => 3, 10 => 4 } } }
    end

    trait :roguish_finesse do
      slug { 'roguish_finesse' }
      origin_value { 'rogue' }
      info { { increase: { skill_points: 3 } } }
    end
  end
end
