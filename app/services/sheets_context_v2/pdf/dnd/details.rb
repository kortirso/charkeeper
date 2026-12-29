# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Dnd
      module Details
        def details
          rows = {
            movement: movement, darkvision: darkvision, languages: languages, weapons: weapons,
            armor: armor, tools: trained_items(data.tools + data.music), money: loose_coins, extra: extra_resources
          }
          defenses + rows.compact_blank.map { |key, value| [label(key), value] }
        end

        private

        def extra_resources
          other_resources.drop(2).map do |title, current, maximum|
            "#{title} #{[current, maximum].compact.join(' / ')}"
          end.join(' · ')
        end

        def movement
          speeds = stats.speeds.to_h
          speeds = speeds.slice(*stats.movement_modes) unless classic?
          speeds.filter_map do |key, value|
            "#{label(key)} #{value}" if value.to_i.positive?
          end.join(' · ')
        end

        def darkvision
          value = stats.darkvision
          "#{value} #{label(:feet)}" if value.to_i.positive?
        end

        def loose_coins
          return unless data.money.to_i.positive? && equipment.rows.empty?

          equipment.coins.map { |coin| "#{coin[:label]} #{coin[:value]}" }.join(' · ')
        end

        def defenses
          stats.resistances.filter_map do |key, types|
            [label(key), training('damages', types)] if types.present?
          end
        end

        def weapons
          groups = training('weaponSkills', data.weapon_core_skills)
          [groups, trained_items(Array(data.weapon_skills))].compact_blank.join(', ')
        end

        def armor
          keys = Array(data.armor_proficiency)
          shield = label(:shield) if keys.include?('shield')
          [training('armorSkills', keys - ['shield']), shield].compact_blank.join(', ')
        end

        def trained_items(keys)
          keys.filter_map { |key| translate(item_names[key]) }.join(', ')
        end

        def item_names
          keys = Array(data.weapon_skills) + data.tools + data.music
          @item_names ||= ::Item.dnd.where(slug: keys, user_id: nil).pluck(:slug, :name).to_h
        end

        def training(category, keys)
          Array(keys).map { |key| translate(::Dnd5::Character.config.dig(category, key, 'name')) || key }.join(', ')
        end

        def languages
          data.languages.map { |key| translate(::Dnd2024::Character.config.dig('languages', key, 'name')) || key }.join(', ')
        end
      end
    end
  end
end
