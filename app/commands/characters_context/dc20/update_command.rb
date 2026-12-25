# frozen_string_literal: true

module CharactersContext
  module Dc20
    class UpdateCommand < BaseCommand
      include Deps[
        attach_avatar_by_url: 'commands.image_processing.attach_avatar_by_url',
        attach_avatar_by_file: 'commands.image_processing.attach_avatar_by_file',
        refresh_feats: 'services.characters_context.dc20.refresh_feats',
        cache: 'cache.avatars',
        add_feat: 'commands.characters_context.dc20.feats.add',
        change_form: 'commands.characters_context.dc20.wild_forms.change'
      ]

      # rubocop: disable-next Metrics/BlockLength
      use_contract do
        config.messages.namespace = :dc20_character

        params do
          required(:character).filled(type?: ::Dc20::Character)
          optional(:subclass).filled(:string)
          optional(:level).filled(:integer, gteq?: 1, lteq?: 20)
          optional(:abilities).hash do
            required(:mig).filled(:integer, gteq?: -2, lteq?: 7)
            required(:agi).filled(:integer, gteq?: -2, lteq?: 7)
            required(:int).filled(:integer, gteq?: -2, lteq?: 7)
            required(:cha).filled(:integer, gteq?: -2, lteq?: 7)
          end
          optional(:save_bonuses).hash
          optional(:health).hash do
            required(:current).filled(:integer)
            required(:temp).filled(:integer)
            optional(:max).filled(:integer)
          end
          optional(:combat_expertise).value(:array).each(included_in?: ::Dc20::Character.combat_expertise.keys)
          optional(:name).filled(:string, max_size?: 50)
          optional(:avatar_file).hash do
            required(:file_content).filled(:string)
            required(:file_name).filled(:string)
          end
          optional(:avatar_url).filled(:string)
          optional(:file)
          optional(:skill_levels).hash
          optional(:skill_expertise).value(:array)
          optional(:trade_levels).hash
          optional(:trade_expertise).value(:array)
          optional(:trade_knowledge).hash
          optional(:language_levels).hash
          optional(:skill_points).filled(:integer)
          optional(:trade_points).filled(:integer)
          optional(:language_points).filled(:integer)
          optional(:conditions).maybe(:array).each(:string)
          optional(:conditions_v2).hash
          optional(:paths).hash
          optional(:path_points).filled(:integer)
          optional(:stamina_points).hash do
            required(:current).filled(:integer)
          end
          optional(:mana_points).hash do
            required(:current).filled(:integer)
          end
          optional(:grit_points).hash do
            required(:current).filled(:integer)
          end
          optional(:rest_points).hash do
            required(:current).filled(:integer)
          end
          optional(:maneuvers).value(:array)
          optional(:selected_features).hash
          optional(:ancestry_feats).hash
          optional(:resistances).value(:array)
          optional(:spell_class).filled(:string)
          optional(:spell_filter).hash do
            optional(:source).maybe(:string)
            optional(:schools).maybe(:array).each(:string)
            optional(:origin_tags).value(:array, size?: 2).each(:string)
          end
          optional(:wild_form).maybe(:string)
          optional(:reduced_cost).filled(:bool)
        end

        rule(:spell_filter) do
          tags = value&.dig(:origin_tags)
          key.failure(I18n.t('validation_error')) if tags && tags.uniq.size != 2
        end

        rule(:avatar_file, :avatar_url, :file).validate(:check_only_one_present)
      end

      private

      def lock_key(input) = input[:character].update_lock_key
      def lock_time = 0

      def validate_content(input)
        input[:character].reload
        return [I18n.t('validation_error')] unless valid_saves?(input) && valid_subclass?(input)

        if input.key?(:ancestry_feats)
          selection = ::Dc20::AncestrySelection.new(input[:ancestry_feats], character: input[:character])
          return [I18n.t('validation_error')] unless selection.valid?

          input[:ancestry_points] = selection.remaining
        end

        nil
      end

      def valid_subclass?(input)
        return true unless input.key?(:subclass)

        data = input[:character].data
        return false if input.fetch(:level, data.level) < 3

        info = ::Dc20::Character.class_info(data.main_class)
        choice = input[:subclass]
        return false unless choice == 'paragon' || info.fetch('subclasses').key?(choice)

        data.subclass.blank? || data.subclass == choice || info.dig('legacy_subclasses', data.subclass).present?
      end

      def valid_saves?(input)
        return true unless input.key?(:save_bonuses) || input.key?(:abilities)

        data = input[:character].data
        bonuses = input.fetch(:save_bonuses, data.save_bonuses)
        charisma = input.dig(:abilities, :cha) || data.abilities.fetch('cha')
        valid_save_bonuses?(bonuses) && bonuses.values.sum <= charisma + 2
      end

      def valid_save_bonuses?(bonuses)
        return false unless (bonuses.keys.map(&:to_s) - ::Dc20::CharacterData::BASE_SAVES.keys).empty?

        bonuses.values.all? { |points| points.is_a?(Integer) && points.between?(0, 3) }
      end

      def do_prepare(input)
        data = input[:character].data
        if input.key?(:save_bonuses)
          input[:save_bonuses] = ::Dc20::CharacterData::BASE_SAVES.merge(input[:save_bonuses].stringify_keys)
        end

        prepare_mastery(input, data, :skill) if input.key?(:skill_levels)
        prepare_mastery(input, data, :trade) if input.key?(:trade_levels)

        prepare_languages(input, data) if input.key?(:language_levels)
        apply_doomed(input, data) if input.key?(:conditions_v2)

        prepare_progression(input, data)
      end

      def prepare_progression(input, data)
        prepare_abilities(input, data) if input.key?(:abilities)
        apply_ancestry(input, data) if input.key?(:ancestry_feats)
        apply_level_gains(input, data) if input.key?(:level)
        apply_subclass(input, data) if input.key?(:subclass)
        apply_bloodline(input, data) if data.main_class == 'sorcerer' && %i[level selected_features].intersect?(input.keys)
      end

      def apply_bloodline(input, data)
        previous = bloodline_points(data.selected_features, data.level)
        features = input.fetch(:selected_features, data.selected_features).stringify_keys
        current = bloodline_points(features, input.fetch(:level, data.level))
        input[:ancestry_points] = input.fetch(:ancestry_points, data.ancestry_points) + current - previous
      end

      def bloodline_points(features, level)
        return 0 unless features['innate_power'] == 'ancestral_bloodline'

        level >= 5 ? 4 : 2
      end

      def apply_subclass(input, data)
        return if data.subclass == input[:subclass]
        return unless %w[chaos spellweaver].include?(input[:subclass])

        # Both beta subclasses use the Paragon flavor benefit until they have their own.
        input[:trade_points] = input.fetch(:trade_points, data.trade_points) + 1
      end

      def apply_ancestry(input, data)
        input[:ancestries] = input[:ancestry_feats].keys.map(&:to_s)
        counts = input[:ancestry_feats].values.flatten.tally
        input[:ancestry_features] = counts
        apply_trait_points(input, data, counts)
      end

      def apply_trait_points(input, data, counts)
        { 'attribute' => 1, 'skill' => 2 }.each do |kind, amount|
          slug = "#{kind}_increase"
          points = :"#{kind}_points"
          change = counts.fetch(slug, 0) - data.ancestry_features.fetch(slug, 0)
          input[points] = input.fetch(points, data[points]) + (change * amount)
        end
      end

      def prepare_languages(input, data)
        levels = input[:language_levels].stringify_keys
        levels['common'] = 2 if data.language_levels['common'] == 2
        input[:language_levels] = levels
        input[:language_points] = points_after_ranks(data.language_points, data.language_levels, levels)
      end

      def apply_doomed(input, data)
        return if data.wild_form || input.key?(:health)

        loss = input[:conditions_v2].stringify_keys['doomed'].to_i - data.conditions_v2['doomed'].to_i
        input[:health] = data.health.merge('current' => data.health.fetch('current') - loss) if loss.positive?
      end

      def prepare_mastery(input, data, kind)
        levels = :"#{kind}_levels"
        expertise = :"#{kind}_expertise"
        points = :"#{kind}_points"
        expertise_points = :"#{kind}_expertise_points"
        change = input.fetch(expertise, data[expertise]).size - data[expertise].size
        reserved = [data[expertise_points], change].min

        input[points] = points_after_ranks(data[points], data[levels], input[levels]) - (change - reserved)
        input[expertise_points] = data[expertise_points] - reserved
      end

      def points_after_ranks(points, previous, current)
        [points + previous.values.sum - current.values.sum, 0].max
      end

      def apply_level_gains(input, data)
        previous = [data.level, data.highest_level].max
        input[:highest_level] = [previous, input[:level]].max
        (previous.next..input[:level]).each do |level|
          ::Dc20::ClassTable.gains(level).each do |key, amount|
            input[key] = input.fetch(key, data[key.to_s]) + amount
          end
        end
      end

      def prepare_abilities(input, data)
        first_assignment = data.guide_step == 1
        previous_int = first_assignment ? 0 : data.abilities.fetch('int')
        input[:skill_points] = input.fetch(:skill_points, data.skill_points) + input[:abilities][:int] - previous_int
        input[:attribute_points] = points_after_ranks(data.attribute_points, data.abilities, input[:abilities])
        input[:guide_step] = nil if first_assignment
      end

      def do_persist(input) # rubocop: disable Metrics/AbcSize
        if input[:wild_form] || (input[:health] && input[:character].data.wild_form)
          return change_form.call(input.slice(:character, :wild_form, :reduced_cost, :health).compact)
        end

        input.delete(:reduced_cost)

        assign_data(input[:character], input)
        input[:character].assign_attributes(input.slice(:name))
        input[:character].save!

        refresh_ancestry_feats(input) if input.key?(:ancestry_feats)
        refresh_maneuver_feats(input[:character]) if input.key?(:maneuvers)

        if %i[level subclass selected_features ancestry_feats].intersect?(input.keys)
          refresh_feats.call(character: input[:character])
        end
        upload_avatar(input)

        { result: input[:character] }
      end

      def assign_data(character, input)
        initial = input.key?(:guide_step) && character.data.level == 1 && !character.data.wild_form
        fields = input.except(:character, :avatar_file, :avatar_url, :file, :name)
        character.data = character.data.attributes.merge(fields.deep_stringify_keys)
        initialize_health(character) if initial
      end

      def initialize_health(character)
        data = character.data
        base = ::Dc20::ClassTable.new(data.main_class).at(1).fetch(:hp)
        return unless data.health.fetch('current') == base && data.rest_points.fetch('current').zero?

        sheet = character.decorator
        data.health = data.health.merge('current' => sheet.health.fetch('max'))
        data.rest_points = { 'current' => sheet.rest_points.fetch('max') }
      end

      def refresh_ancestry_feats(input) # rubocop: disable Metrics/AbcSize
        current_slugs = input[:ancestry_feats].values.flatten
        existing_slugs = input[:character].feats.joins(:feat).where(feats: { origin: 0 }).pluck('feats.slug')

        input[:character].feats.joins(:feat).where(feats: { origin: 0, slug: (existing_slugs - current_slugs) }).delete_all
        ::Dc20::Feat.where(origin: 0, slug: (current_slugs - existing_slugs)).map do |feat|
          add_feat.call({ character: input[:character], feat: feat })
        end
      end

      def refresh_maneuver_feats(character)
        character.feats.joins(:feat).where(feats: { origin: 3 }).delete_all
        feats_for_adding = ::Dc20::Feat.where(origin: 3, slug: character.data.maneuvers).map do |feat|
          {
            feat_id: feat.id,
            character_id: character.id,
            ready_to_use: true
          }
        end
        ::Character::Feat.upsert_all(feats_for_adding) if feats_for_adding.any?
      end

      def upload_avatar(input) # rubocop: disable Metrics/AbcSize
        return if input.slice(:avatar_file, :avatar_url, :file).keys.blank?

        attach_avatar_by_file.call({ character: input[:character], file: input[:avatar_file] }) if input[:avatar_file]
        attach_avatar_by_url.call({ character: input[:character], url: input[:avatar_url] }) if input[:avatar_url]
        return unless input[:file]

        input[:character].avatar.attach(input[:file])
        cache.push_item(item: input[:character].avatar)
      rescue StandardError => _e
      end
    end
  end
end
