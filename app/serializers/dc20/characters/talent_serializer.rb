# frozen_string_literal: true

module Dc20
  module Characters
    class TalentSerializer < ApplicationSerializer
      ATTRIBUTES = %i[id slug title description origin_value level multiple selected available paragon selection options
                      history].freeze

      attributes(*ATTRIBUTES)

      def title
        translate(object.title)
      end

      def level
        object.conditions['level']
      end

      def multiple
        object.info['multiple']
      end

      def description
        Charkeeper::Container.resolve('markdown').call(
          value: translate(object.description),
          version: (context ? (context[:version] || nil) : nil),
          initial_version: '0.3.20'
        )
      end

      def selected # rubocop: disable Naming/PredicateMethod
        context[:rules]&.selected?(object) || false
      end

      def available # rubocop: disable Naming/PredicateMethod
        context[:rules]&.eligible?(object)
      end

      def paragon # rubocop: disable Naming/PredicateMethod
        context[:rules]&.paragon?(object)
      end

      def selection
        object.info['selection']
      end

      def history
        return [] unless selected

        context[:data].talent_choices.filter_map do |choice|
          next unless choice['talent_id'] == object.id

          choice_label(choice)
        end
      end

      def choice_label(choice)
        labels = choice['picks'].map { |key| translate(object.options[key]) }
        labels << translate(context[:rules].feature_title(choice['feature_id'])) if choice['feature_id']
        labels.compact.join(' · ').presence
      end

      def options
        return unless selection

        ::Dc20::TalentOptions.new(context[:data], object).available.transform_values { |label| translate(label) }
      end
    end
  end
end
