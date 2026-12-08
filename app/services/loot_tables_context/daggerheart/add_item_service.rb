# frozen_string_literal: true

module LootTablesContext
  module Daggerheart
    class AddItemService
      def initialize(client: DaggerheartLootApi::Client.new, mapper: ItemMapper.new)
        @client = client
        @mapper = mapper
        @add_item = Charkeeper::Container.resolve('commands.characters_context.items.add')
      end

      def call(character:, token:)
        payload = Rails.application.message_verifier(:loot_result).verify(token).with_indifferent_access

        loot_table = LootTable.daggerheart.active.find(payload.fetch(:loot_table_id))
        item = resolve_item(loot_table, payload.fetch(:result_id))
        return item if item.key?(:errors)

        add_result = @add_item.call(character: character, item: item.fetch(:result))
        return add_result if add_result[:errors]

        { result: add_result[:result] }
      rescue ActiveSupport::MessageVerifier::InvalidSignature, ActiveRecord::RecordNotFound, KeyError
        { errors: ['Loot result is no longer available'] }
      rescue Faraday::Error
        { errors: ['Could not load loot item'] }
      end

      private

      def resolve_item(loot_table, result_id)
        return local_item(loot_table, result_id) if loot_table.source == 'charkeeper'

        external_item(loot_table, result_id)
      end

      def local_item(loot_table, result_id)
        item = ::Daggerheart::Item.where(user_id: nil, external_source: nil).find(result_id)
        associate(loot_table, item)
      end

      def external_item(loot_table, external_id)
        item = ::Daggerheart::Item.find_by(external_source: loot_table.source, external_id: external_id)
        return associate(loot_table, item) if item

        response = @client.record(id: external_id)
        return { errors: ['Could not load loot item'] } unless response[:status] == 200

        item = create_external_item(response[:body])
        associate(loot_table, item)
      end

      def create_external_item(record)
        ::Daggerheart::Item.create!(@mapper.call(record))
      rescue ActiveRecord::RecordNotUnique
        ::Daggerheart::Item.find_by!(external_source: 'daggerheart_loot', external_id: record.fetch('id'))
      end

      def associate(loot_table, item)
        LootTableItem.find_or_create_by!(loot_table: loot_table, item: item)

        { result: item }
      end
    end
  end
end
