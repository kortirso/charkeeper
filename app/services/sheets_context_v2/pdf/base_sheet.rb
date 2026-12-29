# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    class BaseSheet
      include TranslateHelper

      def initialize(character)
        @character = character
        @data = character.data
        @stats = decorate
      end

      def identity
        details = identity_parts.compact_blank.join('   /   ')
        { name: character.name, level: data.level, avatar: character.avatar, details: details }
      end

      def skill_count = stats.skills.size

      def skills(limit: skill_count)
        skill_rows(limit).map do |skill|
          short = translate(character.class.abilities.dig(skill[:ability], 'shortName'))
          skill_row(skill, short)
        end.sort_by { |row| row.first.to_s.downcase.tr('ёáéíóúü', 'еaeiouu') }
      end

      def attacks
        stats.attacks.sort_by { |item| item[:ready_to_use] ? 0 : 1 }.map do |item|
          {
            name: item[:name], ready: item[:ready_to_use], bonus: attack_value(item),
            damage: damage(item), range: attack_range(item), details: attack_details(item)
          }
        end
      end

      private

      attr_reader :character, :data, :stats

      def decorate = character.decorator

      def skill_rows(limit) = stats.skills.take(limit)

      def skill_row(skill, short)
        [skill[:name], short, skill_rank(skill[:level]), signed(skill[:modifier])]
      end

      def label(key)
        I18n.t(key, scope: "services.sheets_context_v2.#{system.downcase}")
      end

      def catalog(group, key)
        translate(character.class.config.dig(group, key, 'name')) || key
      end

      def signed(value)
        value.positive? ? "+#{value}" : value.to_s
      end

      def damage(item)
        bonus = item[:damage_bonus].to_i
        "#{item[:damage]}#{signed(bonus) unless bonus.zero?}"
      end

      def attack_details(item)
        features = Array(item[:features]).map { |text| Nokogiri::HTML.fragment(text.to_s).text }
        [*item[:tags].values, *features].compact_blank.join(' · ')
      end

      def loose_money
        data.money if data.money.to_i.positive? && equipment.rows.empty?
      end
    end
  end
end
