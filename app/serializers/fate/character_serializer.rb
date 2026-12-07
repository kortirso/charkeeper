# frozen_string_literal: true

module Fate
  class CharacterSerializer < ApplicationSerializer
    include Deps[cache: 'cache.avatars']

    attributes :provider, :id, :name, :created_at, :avatar, :aspects, :phase_trio, :skills_system, :additional_skills,
               :selected_skills, :stress_system, :custom_stress, :selected_stress, :max_stress, :consequences, :stunts,
               :fate_points, :refresh_points, :selected_approaches, :skills, :approaches, :features

    delegate :max_stress, :refresh_points, :skills, :approaches, :features, :stunts, to: :decorator
    delegate :data, to: :object
    delegate :aspects, :phase_trio, :skills_system, :additional_skills, :selected_skills, :stress_system, :custom_stress,
             :selected_stress, :consequences, :fate_points, :selected_approaches, to: :data

    def provider
      'fate'
    end

    def avatar
      cache.fetch_item(id: object.id)
    end

    def decorator
      @decorator ||= {}
      @decorator.fetch(object.id) do |key|
        @decorator[key] = object.decorator(
          simple: (context ? (context[:simple] || false) : false),
          version: (context ? (context[:version] || nil) : nil)
        )
      end
    end
  end
end
