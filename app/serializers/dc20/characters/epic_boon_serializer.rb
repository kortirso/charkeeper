# frozen_string_literal: true

module Dc20
  module Characters
    class EpicBoonSerializer < ApplicationSerializer
      attributes :id, :slug, :title, :description, :level, :options, :available

      def title = translate(object.title)
      def description = translate(object.description)
      def level = object.conditions['level']
      def options = object.options&.transform_values { |label| translate(label) }
      def available = object.available_boon?(context[:data]) # rubocop: disable Naming/PredicateMethod
    end
  end
end
