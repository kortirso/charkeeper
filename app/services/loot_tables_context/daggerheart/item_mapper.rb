# frozen_string_literal: true

module LootTablesContext
  module Daggerheart
    class ItemMapper
      KIND_MAPPING = {
        'item' => 'item',
        'consumable' => 'consumables',
        'weapon' => 'primary weapon',
        'secondary' => 'secondary weapon',
        'armor' => 'armor'
      }.freeze
      TRAIT_MAPPING = {
        'agility' => 'agi',
        'strength' => 'str',
        'finesse' => 'fin',
        'instinct' => 'ins',
        'presence' => 'pre',
        'knowledge' => 'know'
      }.freeze
      DAMAGE_TYPE_MAPPING = { 'mag' => 'magic', 'phy' => 'physical' }.freeze

      def call(record)
        {
          type: 'Daggerheart::Item',
          kind: KIND_MAPPING.fetch(record.fetch('kind')),
          slug: "daggerheart-loot-#{record.fetch('id')}",
          name: record.fetch('name'),
          description: record.fetch('text'),
          data: {},
          info: info(record),
          modifiers: modifiers(record),
          external_source: 'daggerheart_loot',
          external_id: record.fetch('id'),
          user_id: nil
        }
      end

      private

      def info(record)
        stats = record['stats'] || {}
        result = {}
        result['tier'] = record['tier'] if record['tier']
        result['features'] = [record['text']] if record['text']&.values&.any?(&:present?)
        return result unless %w[weapon secondary].include?(record['kind'])

        result.merge(weapon_info(stats))
      end

      def weapon_info(stats)
        damage = stats['damage'] || {}
        {
          'range' => stats['range'],
          'trait' => TRAIT_MAPPING.fetch(stats['trait'], stats['trait']),
          'burden' => stats['burden'],
          'damage' => damage['dice'],
          'damage_bonus' => damage['bonus'],
          'damage_type' => DAMAGE_TYPE_MAPPING.fetch(damage['type'], damage['type'])
        }.compact
      end

      def modifiers(record)
        return {} unless record['kind'] == 'armor'

        stats = record['stats'] || {}
        thresholds = stats['thresholds'] || {}
        {
          'armor_score' => { 'type' => 'add', 'value' => stats['armor_score'] },
          'damage_thresholds.major' => { 'type' => 'add', 'value' => thresholds['major'] },
          'damage_thresholds.severe' => { 'type' => 'add', 'value' => thresholds['severe'] }
        }.reject { |_key, value| value['value'].nil? }
      end
    end
  end
end
