# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Dc20
      module Combat
        def defenses
          [
            [label(:precision), *stats.precision_defense.values_at(:default, :heavy, :brutal)],
            [label(:area), *stats.area_defense.values_at(:default, :heavy, :brutal)]
          ]
        end

        def metrics
          movement = { speed: stats.speeds['ground'], start: stats.starting_movement, jump: stats.jump, tier: stats.tier }
          movement.merge(rolls).map { |key, value| [label(key), value] }
        end

        def resources
          health = stats.health
          [
            [label(:hp), health['current'], health['max']], [label(:temp), health['temp']],
            *pools
          ]
        end

        def thresholds
          health = stats.health
          [
            [label(:bloodied), health['bloodied']], [label(:wounded), health['well_bloodied']],
            [label(:death), health['death_threshold']], [label(:death_save), signed(death_save)]
          ]
        end

        def attacks
          stats.attacks.sort_by { |item| item[:ready_to_use] ? 0 : 1 }.map do |item|
            {
              name: item[:name], ready: item[:ready_to_use], bonus: signed(item[:attack_bonus]),
              damage: item[:damage], range: distance(item[:distance]).presence || '—', details: attack_details(item)
            }
          end
        end

        private

        def death_save
          stats.death_save_bonus - data.conditions_v2['exhaustion'].to_i
        end

        def rolls
          {
            dc: stats.save_dc, attack: signed(stats.attack),
            martial: signed(stats.martial_check), spell: signed(stats.spell_check)
          }
        end

        def pools
          %i[stamina mana rest grit].filter_map do |key|
            values = stats.public_send("#{key}_points")
            next if values['max'].to_i.zero? && values['current'].to_i.zero?

            [label(key), values['current'], values['max']]
          end
        end

        def attack_details(item)
          values = [
            "#{label(:heavy)} #{item[:heavy_damage]}", "#{label(:brutal)} #{item[:brutal_damage]}",
            "#{label(:critical)} #{signed(item[:critical_bonus])}"
          ]
          values << "#{label(:combined)} #{item[:brutal_damage] + item[:critical_on_brutal]}" if item[:critical_on_brutal]
          values.concat(item[:tags].values).join(' · ')
        end
      end
    end
  end
end
