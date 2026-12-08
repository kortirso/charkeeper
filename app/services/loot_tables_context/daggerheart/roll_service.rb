# frozen_string_literal: true

module LootTablesContext
  module Daggerheart
    class RollService
      def initialize(client: DaggerheartLootApi::Client.new)
        @client = client
      end

      def call(loot_table:, options: {})
        loot_table.source == 'charkeeper' ? roll_local(loot_table, options) : roll_external(loot_table, options)
      rescue Faraday::Error
        { errors: ['Could not roll on the loot table'] }
      end

      private

      def roll_local(loot_table, options)
        dice = integer_option(options, 'dice')
        bounds = loot_table.configuration.dig('options', 'dice')
        return invalid_options unless dice&.between?(bounds.fetch('min'), bounds.fetch('max'))

        item = ::Daggerheart::Item.loot(type: loot_table.configuration.fetch('kind'), dices: dice)
        return { errors: ['Loot item was not found'] } unless item

        {
          result: {
            dice: { kind: 'nd12', count: dice },
            items: [local_item(item, loot_table)]
          }
        }
      end

      def roll_external(loot_table, options)
        payload = external_payload(loot_table, options)
        return invalid_options unless payload

        response = @client.roll(section: loot_table.external_id, payload: payload)
        return { errors: ['Could not roll on the loot table'] } unless response[:status] == 200

        body = response[:body]
        {
          result: {
            dice: body['dice'],
            bump: body['bump'],
            items: body.fetch('results').map { |result| external_item(result, loot_table) }
          }.compact
        }
      end

      def external_payload(loot_table, options)
        configuration = loot_table.configuration

        case loot_table.mode
        when 'alt' then alt_payload(configuration, options)
        when 'table' then {}
        when 'part' then part_payload(configuration, options)
        when 'std' then standard_payload(configuration, options)
        end
      end

      def alt_payload(configuration, options)
        rarity = options['rarity']
        kind = options['kind']
        return unless configuration.dig('options', 'rarity')&.include?(rarity)
        return unless configuration.dig('options', 'kinds')&.include?(kind)

        { rarity: rarity, kinds: [kind] }
      end

      def part_payload(configuration, options)
        part = options['part']
        return unless configuration.fetch('parts', []).pluck('id').include?(part)

        { part: part }
      end

      def standard_payload(configuration, options)
        dice = integer_option(options, 'dice')
        bounds = configuration.dig('options', 'dice')
        return unless dice&.between?(bounds.fetch('min'), bounds.fetch('max'))

        { dice: dice }
      end

      def local_item(item, loot_table)
        {
          id: item.id,
          kind: item.kind,
          name: item.name,
          description: item.description,
          token: token_for(loot_table, item.id)
        }
      end

      def external_item(result, loot_table)
        record = result.fetch('record')
        {
          id: record.fetch('id'),
          kind: record.fetch('kind'),
          name: record.fetch('name'),
          description: record['plain'] || record.fetch('text'),
          roll: result['n'],
          token: token_for(loot_table, record.fetch('id'))
        }
      end

      def token_for(loot_table, result_id)
        Rails.application.message_verifier(:loot_result).generate(
          { loot_table_id: loot_table.id, result_id: result_id },
          expires_in: 15.minutes
        )
      end

      def integer_option(options, key)
        Integer(options[key], exception: false)
      end

      def invalid_options
        { errors: ['Invalid loot table options'] }
      end
    end
  end
end
