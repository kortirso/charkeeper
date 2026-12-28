# frozen_string_literal: true

module CharactersContext
  module Nimble
    class UpdateCommand < BaseCommand
      include Deps[
        cache: 'cache.avatars',
        add_feat: 'commands.characters_context.nimble.feats.add',
        refresh_feats: 'services.characters_context.nimble.refresh_feats'
      ]

      # rubocop: disable-next Metrics/BlockLength
      use_contract do
        Forms = Dry::Types['strict.string'].enum('harmless', 'fearsome', 'beast_of_pack', 'beast_of_nightmares')

        params do
          required(:character).filled(type?: ::Nimble::Character)
          optional(:subclass).filled(:string)
          optional(:level).filled(:integer, gteq?: 1, lteq?: 20)
          optional(:abilities).hash do
            required(:str).filled(:integer, gteq?: -1, lteq?: 7)
            required(:dex).filled(:integer, gteq?: -1, lteq?: 7)
            required(:int).filled(:integer, gteq?: -1, lteq?: 7)
            required(:wil).filled(:integer, gteq?: -1, lteq?: 7)
          end
          optional(:health).hash do
            required(:current).filled(:integer, gteq?: 0)
            required(:temp).filled(:integer, gteq?: 0)
            required(:max).filled(:integer, gteq?: 1)
          end
          optional(:name).filled(:string, max_size?: 50)
          optional(:file)
          optional(:guide_step).maybe(:integer)
          optional(:skill_levels).hash
          optional(:skill_points).maybe(:integer)
          optional(:hit_die_spent).maybe(:integer)
          optional(:wounds_spent).maybe(:integer)
          optional(:mana_spent).maybe(:integer, gteq?: 0)
          optional(:languages).value(:array).each(:string)
          optional(:conditions).value(:array).each(:string)
          optional(:separate_shield).filled(:bool)
          optional(:selected_features).hash
          optional(:learned_spells).hash
          optional(:money).filled(:integer, gteq?: 0)
          optional(:direbeast_form).maybe(Forms)
        end
      end

      private

      def lock_key(input) = "character_update_#{input[:character].id}"
      def lock_time = 0

      def do_prepare(input) # rubocop: disable Metrics/AbcSize
        if input.key?(:level)
          input[:skill_points] = input[:character].data.skill_points + 1

          if input[:level] < 20
            input[:key_points] = input[:character].data.key_points + 1 if (input[:level] % 4).zero?
            input[:secondary_points] = input[:character].data.secondary_points + 1 if ((input[:level] - 1) % 4).zero?
          end
        end

        if input.key?(:abilities)
          input[:key_points] = 0
          input[:secondary_points] = 0
        end
      end

      def do_persist(input) # rubocop: disable Metrics/AbcSize
        ActiveRecord::Base.transaction do
          input[:character].data = input[:character].data.attributes.merge(input.except(:character, :file, :name).stringify_keys)
          input[:character].assign_attributes(input.slice(:name))
          input[:character].save!

          if input.key?(:level) || input.key?(:subclass) || input.key?(:selected_features)
            refresh_feats.call(character: input[:character])
          end
        end
        upload_avatar(input)

        { result: input[:character] }
      end

      def upload_avatar(input)
        return unless input[:file]

        input[:character].avatar.attach(input[:file])
        cache.push_item(item: input[:character].avatar)
      rescue StandardError => _e
      end
    end
  end
end
