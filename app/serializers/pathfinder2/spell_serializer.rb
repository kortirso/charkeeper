# frozen_string_literal: true

module Pathfinder2
  class SpellSerializer < ApplicationSerializer
    ATTRIBUTES = %i[
      id slug title description origin_value origin_values price info original_title focus_for level
    ].freeze

    attributes(*ATTRIBUTES)

    delegate :focus_for, to: :object

    def title
      translate(object.title)
    end

    def original_title
      object.title['en']
    end

    def description
      result = Charkeeper::Container.resolve('markdown').call(
        value: translate(object.description),
        version: (context ? (context[:version] || nil) : nil),
        initial_version: '0.4.0'
      )
      ActionController::Base.helpers.sanitize(result)
    end

    def origin_value
      object.origin_value.to_s.split(',')
    end

    def origin_values
      Array(object.origin_values).map { |item| catch_missing_i18n(item) { I18n.t("tags.pathfinder.general.#{item}") } }
    end

    def level
      object.info['level']
    end
  end
end
