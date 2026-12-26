# frozen_string_literal: true

module CharactersContext
  class ChangeFeatCommand < BaseCommand
    include Deps[
      character_dnd5_update: 'commands.characters_context.dnd5.update',
      character_dnd2024_update: 'commands.characters_context.dnd2024.update',
      character_daggerheart_update: 'commands.characters_context.daggerheart.update',
      character_dc20_update: 'commands.characters_context.dc20.update',
      character_pathfinder2_update: 'commands.characters_context.pathfinder2.update',
      character_nimble_update: 'commands.characters_context.nimble.update',
      character_cosmere_update: 'commands.characters_context.cosmere.update',
      refresh_daggerheart_feats: 'services.characters_context.daggerheart.refresh_feats'
    ]

    SELECTED_FEATURES_CLASSES = [
      'Dnd2024::Character', 'Daggerheart::Character', 'Dc20::Character', 'Pathfinder2::Character', 'Nimble::Character',
      'Cosmere::Character'
    ].freeze

    use_contract do
      config.messages.namespace = :character_feat

      params do
        required(:character_feat).filled(type?: ::Character::Feat)
        optional(:active).filled(:bool)
        optional(:used_count).filled(:integer)
        optional(:tokens).filled(:integer)
        optional(:dices).maybe(:array).each(:integer)
        optional(:value)
      end
    end

    private

    def lock_key(input)
      link = input[:character_feat]
      return unless input.key?(:active) && link.is_a?(::Character::Feat) && link.character.is_a?(::Dc20::Character)

      link.character.update_lock_key
    end

    def validate_content(input)
      link = input[:character_feat]
      return validate_wild_choice(link, input[:value]) if input[:value] && link.character.is_a?(::Dc20::WildForm)
      return unless input[:active] && link.character.is_a?(::Dc20::Character)

      return if link.feat.activation_available?(link.character, link.id)

      [I18n.t('validation_error')]
    end

    def validate_wild_choice(link, value)
      return unless %w[natural_weapon swim_speed keen_sense].include?(link.feat.slug)

      data = link.character.parent.data
      fire = data.subclass == 'phoenix' && data.level >= 3
      ranks = link.character.data.ancestry_features.fetch(link.feat.slug, 1)
      return if ::Dc20Context::FeatureChoices.valid_option?(link.feat, value, level: data.level, ranks: ranks, fire: fire)

      [I18n.t('validation_error')]
    end

    def do_prepare(input)
      return unless input.key?(:value)

      input[:key] =
        case input[:character_feat].character.type
        when *SELECTED_FEATURES_CLASSES then :selected_features
        when 'Dnd5::Character' then :selected_feats
        end
      return if input[:key].nil?

      input[input[:key]] = { input[:character_feat].feat.slug => input[:value] }
      input[:old_value] = input[:character_feat].value
    end

    def do_persist(input) # rubocop: disable Metrics/AbcSize
      return change_dc20_value(input) if input[:key] && input[:character_feat].character.is_a?(::Dc20::Character)

      input[:character_feat].update!(input.except(:character_feat, :selected_feats, :selected_features, :key, :old_value))

      if input[:key]
        data = input[:character_feat].character.data
        refresh_character(input)&.call(
          :character => input[:character_feat].character.class.find(input[:character_feat].character_id),
          input[:key] => (data[input[:key]] || {}).merge(input[input[:key]]),
          :old_value => input[:old_value]
        )
      end

      if input.key?(:active)
        refresh_feats_service(input)&.call(character: input[:character_feat].character)
      end

      { result: input[:character_feat] }
    end

    def change_dc20_value(input)
      link = input[:character_feat]
      ::Character::Feat.transaction do
        choices = link.character.data.selected_features.merge(input[:selected_features])
        result = character_dc20_update.call(character: link.character, selected_features: choices)
        next result if result[:errors]

        link.update!(input.slice(:value, :active, :used_count, :tokens, :dices))
        { result: link }
      end
    end

    def refresh_character(input)
      case input[:character_feat].character.type
      when 'Dnd5::Character' then character_dnd5_update
      when 'Dnd2024::Character' then character_dnd2024_update
      when 'Daggerheart::Character' then character_daggerheart_update
      when 'Pathfinder2::Character' then character_pathfinder2_update
      when 'Nimble::Character' then character_nimble_update
      when 'Cosmere::Character' then character_cosmere_update
      end
    end

    def refresh_feats_service(input)
      case input[:character_feat].character.type
      when 'Daggerheart::Character' then refresh_daggerheart_feats
      end
    end
  end
end
