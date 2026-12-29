# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Dc20
      module Details
        def details
          rows = {
            **physical,
            training: training,
            languages: languages, limits: limits, defenses: damage_effects,
            penalty: penalty, gold: loose_gold, true_form: stats.health['true_form_current']
          }
          rows.compact_blank.map { |key, value| [label(key), value] }
        end

        private

        def physical
          {
            size: catalog('sizes', stats.size), breath: stats.breath,
            movement: modes(stats.speeds.except('ground')), senses: modes(stats.visions)
          }
        end

        def training
          stats.combat_expertise.map { |key| catalog('combatExpertise', key) }.join(', ')
        end

        def modes(values)
          values.filter_map { |key, value| "#{label(key)} #{value}" if value.positive? }.join(' · ')
        end

        def languages
          data.language_levels.filter_map do |name, level|
            next if level.zero?

            title = name == 'common' ? label(:common) : name
            "#{title} (#{level == 2 ? label(:fluent) : signed(language_bonus)})"
          end.join(', ')
        end

        def language_bonus
          stats.modified_abilities.values_at('int', 'cha').max - data.conditions_v2['exhaustion'].to_i
        end

        def limits
          stamina = "#{label(:sp)} #{stats.stamina_spend_limit}" if stats.stamina_points['max'].positive?
          mana = "#{label(:mp)} #{stats.mana_spend_limit}" if stats.mana_points['max'].positive?
          [stamina, mana].compact.join(' · ')
        end

        def damage_effects
          stats.damages.filter_map do |key, effect|
            text = effect_text(effect)
            "#{catalog('damages', key)} #{text}" if text.present?
          end.join(' · ')
        end

        def effect_text(effect)
          return label(:immune) if effect[:immune]

          flat = signed(-effect[:abs]) unless effect[:abs].zero?
          multiplier = { 1 => '×½', -1 => '×2' }[effect[:multi]]
          [flat, multiplier, (label(:limited) if effect[:limited])].compact.join(' ')
        end

        def penalty
          -stats.equipment_penalty if stats.equipment_penalty.positive?
        end

        def loose_gold
          data.money if data.money.positive? && equipment.rows.empty?
        end
      end
    end
  end
end
