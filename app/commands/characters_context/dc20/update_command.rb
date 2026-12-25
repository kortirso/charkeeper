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
          optional(:money).filled(:integer, gteq?: 0, lteq?: 100_000_000)
          optional(:starting_rolls).value(:array, size?: 4).each(:integer, gteq?: -2, lteq?: 3)
          optional(:abilities).hash do
            required(:mig).filled(:integer, gteq?: -2, lteq?: 8)
            required(:agi).filled(:integer, gteq?: -2, lteq?: 8)
            required(:int).filled(:integer, gteq?: -2, lteq?: 8)
            required(:cha).filled(:integer, gteq?: -2, lteq?: 8)
          end
          optional(:save_bonuses).hash
          optional(:healing).hash do
            required(:amount).filled(:integer, gt?: 0)
            optional(:bleeding).filled(:integer, gteq?: 0)
            optional(:survival_kit).filled(:bool)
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
          optional(:paths).hash do
            required(:martial).filled(:integer, gteq?: 0)
            required(:spellcaster).filled(:integer, gteq?: 0)
          end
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
          optional(:maneuvers).value(:array).each(:string)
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
          optional(:true_form_damage).filled(:integer, gt?: 0)
        end

        rule(:spell_filter) do
          tags = value&.dig(:origin_tags)
          key.failure(I18n.t('validation_error')) if tags && tags.uniq.size != 2
        end

        rule(:healing) do
          conflicting = %i[health true_form_damage wild_form conditions_v2]
          key.failure(I18n.t('validation_error')) if value && values.keys.intersect?(conflicting)
        end

        rule(:avatar_file, :avatar_url, :file).validate(:check_only_one_present)
      end

      private

      def lock_key(input) = input[:character].update_lock_key
      def lock_time = 0

      def validate_content(input)
        data = input[:character].reload.data
        return [I18n.t('validation_error')] unless valid_saves?(input) && valid_subclass?(input) && valid_choices?(input)

        return [I18n.t('validation_error')] unless ::Dc20::Allocation.new(input).valid?
        return [I18n.t('validation_error')] unless valid_path?(input, data)
        return [I18n.t('validation_error')] unless valid_maneuvers?(input)

        validate_ancestry(input)
      end

      def valid_maneuvers?(input)
        slugs = input[:maneuvers]
        return true unless slugs
        return false unless slugs.uniq == slugs

        added = slugs - input[:character].data.maneuvers
        added.empty? || ::Dc20::Feat.maneuvers.where(slug: added).distinct.count(:slug) == added.size
      end

      def valid_path?(input, data)
        return false if input[:spell_class] && !valid_spell_class?(data, input[:spell_class])
        return true unless input[:paths]

        valid_path_balance?(input, data)
      end

      def valid_path_balance?(input, data)
        paths = input[:paths].stringify_keys
        return false if needs_spell_list?(data, paths) && !input[:spell_class]
        return false if data.paths.any? { |key, count| paths.fetch(key) < count }

        remaining = data.path_points - (paths.values.sum - data.paths.values.sum)
        input[:path_points] = remaining
        remaining >= 0
      end

      def needs_spell_list?(data, paths)
        !data.spell_class && paths['spellcaster'] > data.paths['spellcaster'] &&
          ::Dc20::ClassTable::MARTIAL_CLASSES.include?(data.main_class)
      end

      def valid_spell_class?(data, choice)
        return false unless ::Dc20::Character.config.fetch('spell_classes').include?(choice)

        data.spell_class.nil? || data.spell_class == choice
      end

      def valid_choices?(input)
        return true unless input.key?(:selected_features)

        input[:choices] = ::Dc20::FeatureChoices.new(input[:character], input[:selected_features])
        input[:choices].valid?
      end

      def validate_ancestry(input)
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
        prepare_health(input, data)

        prepare_progression(input, data)
        input.delete(:choices)&.apply_points(input)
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
        return unless %w[chaos spellweaver paragon].include?(input[:subclass])

        # The two Sorcerer subclasses share the Paragon trade benefit.
        input[:trade_points] = input.fetch(:trade_points, data.trade_points) + 1
      end

      def apply_ancestry(input, data)
        input[:ancestries] = input[:ancestry_feats].keys.map(&:to_s)
        counts = input[:ancestry_feats].values.flatten.tally
        input[:ancestry_features] = counts
        apply_trait_points(input, data, counts)
      end

      def apply_trait_points(input, data, counts)
        previous = ::Dc20::AncestrySelection.bonuses(data.ancestry_features)
        ::Dc20::AncestrySelection.bonuses(counts).each do |points, amount|
          input[points] = input.fetch(points, data[points]) + amount - previous.fetch(points)
        end
      end

      def prepare_languages(input, data)
        levels = input[:language_levels].stringify_keys
        levels['common'] = 2 if data.language_levels['common'] == 2
        input[:language_levels] = levels
        input[:language_points] = points_after_ranks(data.language_points, data.language_levels, levels)
      end

      def prepare_health(input, data)
        if input[:healing]
          input[:health] = ::Dc20::Health.heal(data, input[:character].decorator.health, **input.delete(:healing))
        end
        return unless input.key?(:conditions_v2)

        prepare_conditions(input, data)
      end

      def prepare_conditions(input, data)
        conditions = input[:conditions_v2].stringify_keys
        conditions.delete('bleeding') if data.wild_form && data.subclass == 'rampant_growth'
        input[:wild_form] = nil if data.wild_form && conditions['unconscious'].to_i.positive?
        input[:conditions_v2] = conditions
        apply_doomed(input, data) unless input.key?(:health)
      end

      def apply_doomed(input, data)
        loss = input[:conditions_v2]['doomed'].to_i - data.conditions_v2['doomed'].to_i
        return unless loss.positive?

        health = data.wild_form ? input[:character].decorator.health : data.health
        data.conditions_v2 = input.delete(:conditions_v2) if data.wild_form
        input[:health] = ::Dc20::Health.lose(health, loss)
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
        (data.level.next..input[:level]).each do |level|
          ::Dc20::ClassTable.gains(level).each do |key, amount|
            input[key] = input.fetch(key, data[key.to_s]) + amount
          end
        end
      end

      def prepare_abilities(input, data)
        first_assignment = data.guide_step == 1
        previous_int = first_assignment ? 0 : data.abilities.fetch('int')
        input[:skill_points] = input.fetch(:skill_points, data.skill_points) + input[:abilities][:int] - previous_int
        input[:attribute_points] = ::Dc20::Allocation.new(input).remaining_attributes
        input.delete(:starting_rolls)
        input[:guide_step] = nil if first_assignment
      end

      def do_persist(input) # rubocop: disable Metrics/AbcSize
        if input[:wild_form] || input[:true_form_damage] || (input[:health] && input[:character].data.wild_form)
          return change_form.call(input.slice(:character, :wild_form, :reduced_cost, :health, :true_form_damage).compact)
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
        fields = input.except(:character, :avatar_file, :avatar_url, :file, :name)
        previous = character.data
        character.data = previous.attributes.merge(fields.deep_stringify_keys)
        ::Dc20::Health.enter_deaths_door(character.data, previous.health.fetch('current')) if input[:health]
        initialize_health(character) if input.key?(:guide_step) && character.data.level == 1 && !character.data.wild_form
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
        slugs = character.data.maneuvers
        catalog = ::Dc20::Feat.maneuvers
        existing = character.feats.joins(:feat).merge(catalog)
        existing.where(prepared_by: nil).where.not(feats: { slug: slugs }).delete_all
        missing = catalog.where(slug: slugs).where.not(id: existing.select(:feat_id))
        add_maneuver_feats(character, missing.pluck(:id))
      end

      def add_maneuver_feats(character, ids)
        rows = ids.map { |id| { feat_id: id, character_id: character.id, ready_to_use: true } }
        ::Character::Feat.upsert_all(rows) if rows.any?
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
