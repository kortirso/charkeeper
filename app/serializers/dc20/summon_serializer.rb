# frozen_string_literal: true

module Dc20
  class SummonSerializer < ApplicationSerializer
    ATTRIBUTES = %i[id name data instances max_health].freeze

    attributes(*ATTRIBUTES)

    delegate :instances, :max_health, to: :decorator

    private

    def decorator
      @decorators ||= {}
      @decorators[object.id] ||= object.decorator(summoner: context[:summoner])
    end
  end
end
