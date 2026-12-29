# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Nimble
      class Sheet < BaseSheet
        SPELL_ORIGINS = %w[spell utility_spell].freeze

        def system = 'Nimble'

        def abilities
          primary = stats.keys
          ::Nimble::Character.abilities.keys.map do |key|
            {
              label: catalog('abilities', key), value: signed(stats.modified_abilities[key]),
              save: save_type(key), save_size: 8, primary: primary.include?(key)
            }
          end
        end

        def metrics
          armor_label = data.separate_shield ? :armor_shield : :armor
          values = { armor_label => armor, :initiative => signed(stats.initiative), :speed => speed }
          values.merge(size: catalog('sizes', data.size), key: signed(stats.key), dc: stats.save_dc).compact.map do |key, value|
            { label: label(key), value: value }
          end
        end

        def resources
          health = stats.health
          [
            [label(:hp), health['current'], health['max']], [label(:temp), health['temp']],
            [label(:wounds), data.wounds_spent, stats.wounds_max], hit_dice, mana
          ].compact
        end

        def details
          languages = data.languages.map { |key| catalog('languages', key) }
          armors = stats.armors.map { |key| catalog('armorSkills', %w[clothes clother].include?(key) ? 'cloth' : key) }
          { languages: languages.join(', '), training: armors.join(', '), money: loose_money }.compact_blank.map do |key, value|
            [label(key), value]
          end
        end

        def feats
          features = stats.features.reject { |item| SPELL_ORIGINS.include?(item[:origin]) }
          ResourceFeats.new(character, features)
        end

        def equipment
          @equipment ||= Equipment.new(character, capacity: stats.inventory)
        end

        def spells = Spells.new(character, stats)

        private

        def speed = "#{stats.speed} #{label(:squares)}"

        def hit_dice
          available = [stats.hit_die_max - data.hit_die_spent, 0].max
          ["#{label(:hit_dice)} (d#{stats.hit_die})", available, stats.hit_die_max]
        end

        def mana
          return unless stats.mana_max.to_i.positive?

          [label(:mana), [stats.mana_max - data.mana_spent, 0].max, stats.mana_max]
        end

        def identity_parts
          ancestry = character.ancestry_name if data.ancestry.present?
          form = translate(stats.direbeast_forms&.dig(data.direbeast_form, 'name')) if data.direbeast_form
          [catalog('classes', data.main_class), subclass, ancestry, form]
        end

        def subclass
          names = ::Nimble::Character.class_info(data.main_class).dig('subclasses', data.subclass, 'name')
          translate(names) || data.subclass
        end

        def armor
          data.separate_shield ? "#{stats.armor} / #{stats.shield}" : stats.armor + stats.shield
        end

        def save_type(key)
          return label(:advantage) if stats.saves.first == key
          return label(:disadvantage) if stats.saves.last == key

          label(:normal)
        end

        def skill_row(skill, short)
          [skill[:name], short, signed(skill[:modifier])]
        end

        def attack_value(item)
          item[:critable] ? label(:yes) : '—'
        end

        def attack_range(item)
          "#{item[:range] || 1} #{label(:squares)}"
        end
      end
    end
  end
end
