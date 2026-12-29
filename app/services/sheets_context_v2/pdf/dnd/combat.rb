# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Dnd
      module Combat
        def metrics
          [
            { label: label(:ac), value: stats.armor_class },
            { label: label(:initiative), value: signed(stats.initiative) },
            { label: label(:speed), value: stats.speed, hint: label(:feet) },
            { label: label(:proficiency), value: signed(stats.proficiency_bonus) }
          ]
        end

        def resources
          health = stats.health.to_h
          [
            [label(:hp), health['current'], health['max']],
            [label(:temp), health['temp']],
            [label(:inspiration), data.heroic_inspiration ? 1 : 0, 1],
            *other_resources.first(2)
          ]
        end

        def hit_dice
          data.hit_dice.filter_map do |die, maximum|
            next unless maximum.positive?

            ["d#{die}", maximum - data.spent_hit_dice[die].to_i, maximum]
          end
        end

        def death_saves
          %w[success failure].map { |key| [label(key), data.death_saving_throws[key].to_i] }
        end

        def attacks
          stats.attacks.compact.sort_by { |item| item[:ready_to_use] ? 0 : 1 }.map do |item|
            next { name: translate(item['name']), details: translate(item['description']) } if item['name']

            {
              name: item[:name], ready: item[:ready_to_use], bonus: signed(item[:attack_bonus]),
              damage: damage(item), range: distance(item), details: attack_details(item)
            }
          end
        end

        private

        def other_resources
          @other_resources ||= begin
            resources = stats.resources.map do |resource|
              resource.values_at(:custom_resources_name, :value, :custom_resources_max_value)
            end
            resources.unshift([label(:bardic), "d#{data.bardic_inspiration}"]) if data.bardic_inspiration
            resources
          end
        end

        def attack_details(item)
          tags = item[:tags].to_h.values
          tags << training('damages', [item[:damage_type]]) if tags.empty? && item[:damage_type]
          tags.join(' · ')
        end

        def distance(item)
          value = item[:distance] || item[:melee_distance] || item[:range_distance]
          "#{value} #{label(:feet)}" if value
        end

        def damage(item)
          value = item[:damage].to_s
          bonus = item[:damage_bonus].to_i
          return [value.to_i + bonus, 0].max.to_s if value.match?(/\A\d+\z/)

          "#{value}#{signed(bonus) unless bonus.zero?}"
        end
      end
    end
  end
end
