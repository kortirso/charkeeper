# frozen_string_literal: true

module LootTablesContext
  module Daggerheart
    class SyncService
      CACHE_KEY = 'loot_tables/daggerheart_loot/etag/v1'
      SOURCE = 'daggerheart_loot'

      def initialize(client: DaggerheartLootApi::Client.new, change_command: LootTablesContext::Daggerheart::ChangeCommand.new)
        @client = client
        @change_command = change_command
      end

      def call
        response = @client.rolls(etag: cached_etag)
        return if response[:status] == 304
        return unless response[:status] == 200

        sync(response[:body])
        Rails.cache.write(CACHE_KEY, response[:etag]) if response[:etag]
      rescue Faraday::Error, ActiveRecord::ActiveRecordError
      end

      private

      def cached_etag
        Rails.cache.read(CACHE_KEY) if LootTable.daggerheart.exists?(source: SOURCE)
      end

      def sync(payload) # rubocop: disable Metrics/AbcSize
        now = Time.current
        sections = payload.fetch('sections').reject { |section| section['id'] == 'std' }
        external_ids = sections.pluck('id')

        LootTable.transaction do
          sections.each do |section|
            table = ::LootTable.find_or_initialize_by(
              provider: 'daggerheart', source: SOURCE, external_id: section.fetch('id')
            )
            @change_command.call(
              loot_table: table,
              title: section.fetch('name'),
              mode: section.fetch('mode'),
              configuration: section.slice('ids', 'parts', 'options'),
              data_version: payload['data_version'],
              active: true,
              last_seen_at: now
            )
          end

          LootTable.daggerheart.where(source: SOURCE).where.not(external_id: external_ids).update_all(active: false)
        end
      end
    end
  end
end
