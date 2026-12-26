# frozen_string_literal: true

FactoryBot.define do
  factory :dc20_item, class: 'Dc20::Item' do
    sequence(:slug) { |i| "item_#{i}" }
    name { { en: slug.titleize } }
    kind { 'item' }

    trait :healing_potion do
      transient do
        tier { 1 }
      end

      slug { "healing_potion_#{tier}" }
      name { { en: "Healing Potion · Tier #{tier}" } }
      kind { 'potion' }
      data { { price: 10 } }
      info { { consume: [{ formula: (2 * tier).to_s }] } }
    end

    trait :defensive_insulated do
      slug { 'defensive_insulated' }
      kind { 'armor' }
      info { { type: 'heavy_armor' } }
      modifiers do
        {
          'pd_base' => { type: 'add', value: '1' },
          'save_advantages.agi' => { type: 'add', value: '-1' },
          'damages' => { type: 'concat', value: %w[fire limited] }
        }
      end
    end

    trait :round_shield do
      slug { 'round_shield' }
      kind { 'shield' }
      info { { features: ['Toss'] } }
      modifiers { { ad_base: { type: 'add', value: '1' } } }
    end

    trait :grimoire do
      slug { 'grimoire' }
      kind { 'focus' }
      info { { features: %w[Vicious Vicious] } }
      modifiers { { spell_attack: { type: 'add', value: '2' } } }
    end

    trait :tarot_deck do
      slug { 'tarot_deck' }
      kind { 'focus' }
      modifiers { { spell_check: { type: 'add', value: '2' } } }
    end

    trait :hand_axe do
      slug { 'hand_axe' }
      kind { 'weapon' }
      info { { range: 'melee', damage: 1, damage_types: ['s'], styles: ['Axe'], features: ['Quick Draw'] } }
    end

    trait :short_sword do
      slug { 'short_sword' }
      kind { 'weapon' }
      info { { range: 'melee', damage: 1, damage_types: ['p'], styles: ['Sword'], features: ['Pinpoint'] } }
    end
  end
end
