# frozen_string_literal: true

module Frontend
  module Daggerheart
    class LootTablesController < Frontend::Daggerheart::BaseController
      include SerializeRelation

      def index
        serialize_relation_v2(loot_tables, ::LootTableSerializer, :loot_tables, cache_options: cache_options)
      end

      def roll
        result = LootTablesContext::Daggerheart::RollService.new.call(loot_table: loot_table, options: options)
        return unprocessable_response(result[:errors], result[:errors]) if result[:errors]

        render json: result[:result], status: :ok
      end

      private

      def loot_tables
        LootTable.daggerheart.active.order(:source, :created_at)
      end

      def cache_options
        { key: "loot_tables/daggerheart/#{I18n.locale}/v1", expires_in: 6.hours }
      end

      def loot_table
        LootTable.daggerheart.active.find(params.expect(:id))
      end

      def options
        params[:options] ? params.require(:options).permit!.to_h : {}
      end
    end
  end
end
