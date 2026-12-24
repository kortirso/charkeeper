# frozen_string_literal: true

module CharactersContext
  module Dnd5
    class UpdateCommand < BaseCommand
      include Deps[
        attach_avatar_by_url: 'commands.image_processing.attach_avatar_by_url',
        attach_avatar_by_file: 'commands.image_processing.attach_avatar_by_file',
        refresh_feats: 'services.characters_context.dnd5.refresh_feats',
        cache: 'cache.avatars'
      ]

      SKILLS = %w[
        acrobatics animal arcana athletics deception history insight intimidation investigation
        medicine nature perception performance persuasion religion sleight stealth survival
      ].freeze
      WEAPON_CORE_SKILLS = %w[light martial].freeze
      ARMOR_PROFICIENCY = %w[light medium heavy shield].freeze
      DAMAGE_TYPES = %w[
        bludge pierce slash acid cold fire force lighting necrotic
        poison psychic radiant thunder
      ].freeze

      # rubocop: disable-next Metrics/BlockLength
      use_contract do
        config.messages.namespace = :dnd5_character

        params do
          required(:character).filled(type?: ::Dnd5::Character)
          optional(:classes).hash
          optional(:subclasses).hash
          optional(:abilities).hash do
            required(:str).filled(:integer, gteq?: 1, lteq?: 30)
            required(:dex).filled(:integer, gteq?: 1, lteq?: 30)
            required(:con).filled(:integer, gteq?: 1, lteq?: 30)
            required(:int).filled(:integer, gteq?: 1, lteq?: 30)
            required(:wis).filled(:integer, gteq?: 1, lteq?: 30)
            required(:cha).filled(:integer, gteq?: 1, lteq?: 30)
          end
          optional(:health).hash do
            required(:current).filled(:integer, gteq?: 0)
            required(:max).filled(:integer, gteq?: 0)
            required(:temp).filled(:integer, gteq?: 0)
          end
          optional(:death_saving_throws).hash do
            required(:success).filled(:integer)
            required(:failure).filled(:integer)
          end
          optional(:coins).hash do
            required(:gold).filled(:integer)
            required(:silver).filled(:integer)
            required(:copper).filled(:integer)
          end
          optional(:money).filled(:integer, gteq?: 0)
          optional(:selected_skills).value(:array).each(included_in?: SKILLS)
          optional(:selected_feats).hash
          optional(:weapon_core_skills).value(:array).each(included_in?: WEAPON_CORE_SKILLS)
          optional(:weapon_skills).value(:array).each(:string)
          optional(:armor_proficiency).value(:array).each(included_in?: ARMOR_PROFICIENCY)
          optional(:languages).value(:array).each(:string)
          optional(:spent_spell_slots).hash
          optional(:spent_hit_dice).hash
          optional(:tools).value(:array).each(:string)
          optional(:music).value(:array).each(:string)
          optional(:resistance).value(:array).each(included_in?: DAMAGE_TYPES)
          optional(:immunity).value(:array).each(included_in?: DAMAGE_TYPES)
          optional(:vulnerability).value(:array).each(included_in?: DAMAGE_TYPES)
          optional(:name).filled(:string, max_size?: 50)
          optional(:avatar_file).hash do
            required(:file_content).filled(:string)
            required(:file_name).filled(:string)
          end
          optional(:avatar_url).filled(:string)
          optional(:file)
          optional(:conditions).maybe(:array).each(:string) # DEPRECATED
          optional(:heroic_inspiration).filled(:bool)
          optional(:bardic_inspiration).maybe(:integer)
          optional(:conditions_v2).hash
        end

        rule(:avatar_file, :avatar_url, :file).validate(:check_only_one_present)

        # ключи classes и subclasses должны быть одинаковые
        rule(:classes) do
          next if value.nil?

          # добавить проверку, что main_class присутствует в списке классов
          key.failure(:invalid_class_name) unless value.keys.all? { |item| item.in?(::Dnd5::Character.classes_info.keys) }
          key.failure(:invalid_level) unless value.values.all? { |item| item.to_i.between?(1, 20) }
        end

        rule(:subclasses) do
          next if value.nil?

          # добавить проверку, что подкласс еще не установлен
          key.failure(:invalid_class_name) unless value.keys.all? { |item| item.in?(::Dnd5::Character.classes_info.keys) }
        end
      end

      private

      def lock_key(input) = "character_update_#{input[:character].id}"
      def lock_time = 0

      def prepare_class_changes(input)
        slugs = input[:classes].keys
        data = input[:character].data
        previous = data.classes.keys
        input[:subclasses] ||= slugs.index_with { |slug| data.subclasses.to_h[slug] }
        input[:added_classes] = slugs - previous
        input[:removed_classes] = previous - slugs
      end

      # rubocop: disable Metrics/AbcSize, Metrics/PerceivedComplexity
      def do_prepare(input)
        if input[:classes]
          input[:level] = input[:classes].values.sum(&:to_i)
          prepare_class_changes(input)
        end

        %i[classes abilities health coins energy spent_spell_slots spent_hit_dice].each do |key|
          input[key]&.transform_values!(&:to_i)
        end
        return if input[:classes].blank?

        input[:hit_dice] = { 6 => 0, 8 => 0, 10 => 0, 12 => 0 }
        input[:classes].each do |key, class_level|
          input[:hit_dice][::Dnd5::Character::HIT_DICES[key]] += class_level
        end

        if input.key?(:money)
          gold, modulus = input[:money].divmod(100)
          silver, copper = modulus.divmod(10)
          input[:coins] = { copper: copper, silver: silver, gold: gold }
        elsif input.key?(:coins)
          input[:money] = (input.dig(:coins, :gold) * 100) + (input.dig(:coins, :silver) * 10) + input.dig(:coins, :copper)
        end
      end

      def do_persist(input)
        input[:character].data =
          input[:character].data.attributes.merge(
            input.except(:character, :avatar_file, :avatar_url, :file, :name).stringify_keys
          )
        input[:character].assign_attributes(input.slice(:name))
        input[:character].save!

        refresh_feats.call(character: input[:character]) if %i[classes subclasses selected_feats].intersect?(input.keys)
        refresh_spells(input) if input[:classes]
        upload_avatar(input)

        { result: input[:character] }
      end
      # rubocop: enable Metrics/AbcSize, Metrics/PerceivedComplexity

      def refresh_spells(input)
        (input[:added_classes] & ::Dnd5::Character::CLASSES_KNOW_SPELLS_LIST).each do |added_class|
          spells =
            ::Dnd5::Spell
              .where('available_for && ?', "{#{added_class}}")
              .map do |spell|
                {
                  character_id: input[:character].id,
                  spell_id: spell.id,
                  data: { ready_to_use: false, prepared_by: added_class }
                }
              end
          ::Character::Spell.upsert_all(spells) if spells.any?
        end

        input[:removed_classes].each do |removed_class|
          input[:character].spells.where("data -> 'prepared_by' ? :prepared_by", prepared_by: removed_class).delete_all
        end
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
