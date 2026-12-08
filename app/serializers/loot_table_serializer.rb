# frozen_string_literal: true

class LootTableSerializer < ApplicationSerializer
  ATTRIBUTES = %i[id source external_id title mode configuration].freeze

  attributes(*ATTRIBUTES)
end
