# frozen_string_literal: true

module Pathfinder2
  class FeatSerializer < ApplicationSerializer
    ATTRIBUTES = %i[id slug title description origin origin_values conditions info].freeze

    attributes(*ATTRIBUTES)

    def title
      translate(object.title)
    end

    def description
      result = Charkeeper::Container.resolve('markdown').call(
        value: translate(object.description),
        version: (context ? (context[:version] || nil) : nil),
        initial_version: '0.3.20'
      )
      result = result&.gsub(/{{[a-z]+}}/, 'x') if context && context[:gsub]
      return ActionController::Base.helpers.sanitize(result) if context && context[:sanitize_description]

      result
    end
  end
end
