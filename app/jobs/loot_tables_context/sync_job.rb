# frozen_string_literal: true

module LootTablesContext
  class SyncJob < ApplicationJob
    queue_as :default

    def perform
      LootTablesContext::Daggerheart::SyncService.new.call
    end
  end
end
