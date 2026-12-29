# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Daggerheart
      module Combat
        def metrics
          %i[tier proficiency evasion armor_score].map { |key| { label: label(key), value: stats.public_send(key) } }
        end

        def thresholds
          major, severe = stats.damage_thresholds.values_at('major', 'severe')
          [
            [label(:minor), interval(1, major - 1), label(:one_wound)],
            [label(:major), interval(major, severe - 1), label(:two_wounds)],
            [label(:severe), "#{severe}+", label(:three_wounds)]
          ]
        end

        def tracks
          [
            track(:wounds, @stats.health_marked, @stats.health_max),
            track(:stress, @stats.stress_marked, @stats.stress_max),
            track(:hope, @stats.hope_marked, @stats.hope_max, scars: @stats.scarred_hope),
            track(:armor, @stats.spent_armor_slots, @stats.armor_slots)
          ]
        end

        def attacks
          stats.attacks.sort_by { |item| item[:ready_to_use] ? 0 : 1 }.map do |item|
            {
              name: item[:name], ready: item[:ready_to_use], bonus: signed(item[:attack_bonus]),
              damage: damage(item),
              range: translate(::Daggerheart::Character.ranges.dig(item[:range], 'name')) || item[:range],
              details: attack_details(item)
            }
          end
        end

        private

        def track(key, marked, maximum, scars: 0)
          capacity = key == :hope ? maximum + scars : [12, maximum].max
          slots = Array.new(capacity.clamp(0, 16)) do |index|
            next :scar if index >= maximum && key == :hope
            next :inactive if index >= maximum

            index < marked ? :marked : :empty
          end
          [label(key), marked, maximum, slots]
        end

        def interval(low, high)
          return '—' if low > high

          low == high ? low.to_s : "#{low}–#{high}"
        end

        def damage(item)
          bonus = item[:damage_bonus].to_i
          "#{item[:damage]}#{signed(bonus) unless bonus.zero?}"
        end

        def attack_details(item)
          features = item[:features].map { |text| ActionController::Base.helpers.strip_tags(text) }
          [trait_name(item[:trait]), *item[:tags].values, *features].compact_blank.join(' · ')
        end
      end
    end
  end
end
