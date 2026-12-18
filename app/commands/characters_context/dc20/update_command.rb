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
        update_wild_form: 'commands.characters_context.dc20.wild_forms.update'
      ]

      LEVELING = {
        2 => { 'talent_points' => 1, 'path_points' => 1 },
        3 => { 'attribute_points' => 1, 'skill_points' => 1, 'trade_points' => 1 },
        4 => { 'ancestry_points' => 2, 'talent_points' => 1, 'path_points' => 1 },
        5 => { 'attribute_points' => 1, 'skill_points' => 2, 'trade_points' => 1 },
        6 => { 'skill_points' => 1, 'talent_points' => 1, 'path_points' => 1 },
        7 => {},
        8 => {
          'attribute_points' => 1,
          'skill_points' => 1,
          'trade_points' => 1,
          'ancestry_points' => 2,
          'talent_points' => 1,
          'path_points' => 1
        },
        9 => {},
        10 => { 'attribute_points' => 1, 'skill_points' => 2, 'trade_points' => 1 }
      }.freeze
      NEW_CLASS_FEATURES_LEVELS = [2, 3, 5].freeze

      # rubocop: disable-next Metrics/BlockLength
      use_contract do
        config.messages.namespace = :dc20_character

        params do
          required(:character).filled(type?: ::Dc20::Character)
          optional(:subclass).filled(:string)
          optional(:level).filled(:integer)
          optional(:abilities).hash do
            required(:mig).filled(:integer, gteq?: -2, lteq?: 7)
            required(:agi).filled(:integer, gteq?: -2, lteq?: 7)
            required(:int).filled(:integer, gteq?: -2, lteq?: 7)
            required(:cha).filled(:integer, gteq?: -2, lteq?: 7)
          end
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
          optional(:guide_step).maybe(:integer)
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
          optional(:ancestry_points).filled(:integer)
          optional(:resistances).value(:array)
          optional(:spell_class).filled(:string)
          optional(:spell_filter).hash do
            optional(:source).maybe(:string)
            optional(:schools).maybe(:array).each(:string)
          end
          optional(:wild_form).maybe(:string)
        end

        rule(:avatar_file, :avatar_url, :file).validate(:check_only_one_present)
      end

      private

      def lock_key(input) = input[:character].update_lock_key
      def lock_time = 0

      def validate_content(input)
        form_id = input[:wild_form]
        return if form_id.nil? || input[:character].children.dc20_wild_form.exists?(form_id)

        [I18n.t('not_found')]
      end

      def do_prepare(input) # rubocop: disable Metrics/AbcSize, Metrics/MethodLength, Metrics/PerceivedComplexity
        data = input[:character].reload.data

        if input.key?(:ancestry_feats)
          input[:ancestries] = input[:ancestry_feats].keys
          input[:ancestry_features] = input[:ancestry_feats].values.flatten.tally
        end
        if input.key?(:abilities)
          input[:attribute_points] = 0
          input[:skill_points] = data.skill_points + input[:abilities][:int] if data.guide_step == 1
        end

        if input.key?(:skill_levels)
          expertise_change = input[:skill_expertise].count - data.skill_expertise.count
          levels_change = input[:skill_levels].values.sum - data.skill_levels.values.sum

          spent_expertise_points = [data.skill_expertise_points, expertise_change].min
          spent_points = [data.skill_points, levels_change].min
          spent_additonal_points =
            expertise_change > data.skill_expertise_points ? (expertise_change - data.skill_expertise_points) : 0

          input[:skill_points] = data.skill_points - spent_points - spent_additonal_points
          input[:skill_expertise_points] = data.skill_expertise_points - spent_expertise_points
        end

        if input.key?(:trade_levels)
          expertise_change = input[:trade_expertise].count - data.trade_expertise.count
          levels_change = input[:trade_levels].values.sum - data.trade_levels.values.sum

          spent_expertise_points = [data.trade_expertise_points, expertise_change].min
          spent_points = [data.trade_points, levels_change].min
          spent_additonal_points =
            expertise_change > data.trade_expertise_points ? (expertise_change - data.trade_expertise_points) : 0

          input[:trade_points] = data.trade_points - spent_points - spent_additonal_points
          input[:trade_expertise_points] = data.trade_expertise_points - spent_expertise_points
        end

        if input.key?(:language_levels)
          input[:language_points] =
            [data.language_points - (input[:language_levels].values.sum - data.language_levels.values.sum), 0].max
        end
      end

      def do_persist(input) # rubocop: disable Metrics/AbcSize
        if input.key?(:health) && input[:character].data.wild_form
          return update_wild_form.call(
            input.slice(:health).merge({ wild_form: ::Dc20::WildForm.find(input[:character].data.wild_form) })
          )
        end

        input[:character].data =
          input[:character].data.attributes.merge(
            input.except(:character, :avatar_file, :avatar_url, :file, :name, :ancestry_feats).stringify_keys
          )
        input[:character].assign_attributes(input.slice(:name))
        input[:character].save!

        refresh_points(input[:character]) if input.key?(:level)
        attach_feats(input[:character], input[:level]) if input[:level].in?(NEW_CLASS_FEATURES_LEVELS)

        refresh_ancestry_feats(input) if input.key?(:ancestry_feats)
        refresh_maneuver_feats(input[:character]) if input.key?(:maneuvers)

        refresh_feats.call(character: input[:character]) if %i[level subclass selected_features].intersect?(input.keys)
        upload_avatar(input)

        { result: input[:character] }
      end

      def attach_feats(character, level)
        feats_relation(character, level).map do |feat|
          add_feat.call({ character: character, feat: feat, with_subfeats: true })
        end
      end

      def feats_relation(character, level)
        ::Dc20::Feat.where(origin: [1, 2], origin_value: character.data.main_class).where("conditions ->> 'level' = '#{level}'")
      end

      def refresh_points(character)
        return if LEVELING[character.data.level].nil?

        character.data =
          character.data.attributes.merge(LEVELING[character.data.level]) { |_key, oldval, newval| newval + oldval }
        character.save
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
