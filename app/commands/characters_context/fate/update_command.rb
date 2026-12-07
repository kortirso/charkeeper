# frozen_string_literal: true

module CharactersContext
  module Fate
    class UpdateCommand < BaseCommand
      include Deps[cache: 'cache.avatars']

      # rubocop: disable-next Metrics/BlockLength
      use_contract do
        SkillsSystems = Dry::Types['strict.string'].enum('core', 'approaches')
        StressSystems = Dry::Types['strict.string'].enum('core', 'condensed')

        params do
          required(:character).filled(type?: ::Fate::Character)
          optional(:name).filled(:string, max_size?: 50)
          optional(:aspects).hash do
            required(:concept).maybe(:string, max_size?: 100)
            required(:trouble).maybe(:string, max_size?: 100)
            required(:a).maybe(:string, max_size?: 100)
            required(:b).maybe(:string, max_size?: 100)
            required(:c).maybe(:string, max_size?: 100)
          end
          optional(:phase_trio).hash do
            required(:a).maybe(:string, max_size?: 1000)
            required(:b).maybe(:string, max_size?: 1000)
            required(:c).maybe(:string, max_size?: 1000)
          end
          optional(:skills_system).filled(SkillsSystems)
          optional(:stress_system).filled(StressSystems)
          optional(:selected_skills).hash
          optional(:additional_skills).hash
          optional(:selected_approaches).hash
          optional(:selected_stress).hash
          optional(:consequences).hash
          optional(:stunts).maybe(:array).each(:hash) do
            required(:id).filled(type?: Integer)
            required(:title).filled(:string, max_size?: 50)
            required(:description).maybe(:string, max_size?: 500)
            optional(:skill).maybe(:string)
            optional(:approach).maybe(:string)
          end
          optional(:fate_points).filled(:integer, gteq?: 0)
          optional(:file)
        end
      end

      private

      def lock_key(input) = "character_update_#{input[:character].id}"
      def lock_time = 0

      def do_prepare(input) # rubocop: disable Metrics/AbcSize
        input[:stunts]&.map! do |stunt|
          stunt[:title] = sanitize(stunt[:title])
          stunt[:description] = sanitize(stunt[:description])
          stunt
        end
        input[:aspects].transform_values! { |value| sanitize(value) } if input.key?(:aspects)
        input[:phase_trio].transform_values! { |value| sanitize(value) } if input.key?(:phase_trio)

        input[:data] = input[:character].data.attributes.merge(input.except(:character, :name, :file).stringify_keys)
      end

      def do_persist(input)
        input[:character].update!(input.slice(:name, :data))

        upload_avatar(input)

        { result: input[:character] }
      end

      def upload_avatar(input)
        return unless input.key?(:file)

        input[:character].avatar.attach(input[:file])
        cache.push_item(item: input[:character].avatar)
      rescue StandardError => _e
      end
    end
  end
end
