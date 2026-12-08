# frozen_string_literal: true

module LootTablesContext
  module Daggerheart
    class ChangeCommand < BaseCommand
      use_contract do
        Modes = Dry::Types['strict.string'].enum('std', 'alt', 'table', 'part')

        params do
          required(:loot_table).filled(type?: LootTable)
          required(:title).hash do
            optional(:en).filled(:string)
            optional(:ru).filled(:string)
          end
          required(:mode).filled(Modes)
          required(:configuration).hash
          required(:data_version).filled(:string)
          required(:active).filled(:bool)
          required(:last_seen_at)
        end
      end

      private

      def do_persist(input)
        input[:loot_table].update!(input.except(:loot_table))

        { result: :ok }
      end
    end
  end
end
