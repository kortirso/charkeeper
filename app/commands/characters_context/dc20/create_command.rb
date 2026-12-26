# frozen_string_literal: true

module CharactersContext
  module Dc20
    class CreateCommand < BaseCommand
      include Deps[
        add_feat: 'commands.characters_context.dc20.feats.add',
        refresh_feats: 'services.characters_context.dc20.refresh_feats'
      ]

      ANCESTRY_FEATS = {
        'human' => %w[attribute_increase human_resilient skill_increase],
        'elf' => %w[nimble peerless_sight speed_increase elf_pd_increase],
        'dwarf' => %w[stone_blood stoic tough thick-skinned],
        'halfling' => %w[halfling_endurance halfling_bravery deft_footwork beast_whisperer],
        'gnome' => %w[rapid_analysis fortified_intellect magnified_vision escape_artist],
        'orc' => %w[brutal_strikes orc_tough orcish_resolve orc_rush],
        'dragonborn' => %w[draconic_protection darkvision draconic_resistance draconic_breath_weapon],
        'giantborn' => %w[giant_resolve unstoppable giantborn_tough giant_willpower],
        'angelborn' => %w[healing_touch radiant_resistance angelborn_guidance divine_glow],
        'fiendborn' => %w[intimidating_presence fiendborn_darkvision fiendish_resistance infernal_constitution]
      }.freeze

      use_contract do
        Classes = Dry::Types['strict.string'].enum(*::Dc20::Character.classes_info.keys)
        Races = Dry::Types['strict.string'].enum(*ANCESTRY_FEATS.keys)

        params do
          required(:user).filled(type?: User)
          required(:name).filled(:string, max_size?: 50)
          required(:main_class).filled(Classes)
          optional(:ancestry_feats).maybe(:hash)
          optional(:default_ancestry).maybe(Races)
          optional(:skip_guide).filled(:bool)
        end
      end

      private

      def validate_content(input)
        return if input[:default_ancestry]
        return if ::Dc20Context::AncestrySelection.new(input[:ancestry_feats]).valid?

        [I18n.t('validation_error')]
      end

      def do_prepare(input)
        input[:ancestry_feats] = ANCESTRY_FEATS.slice(input[:default_ancestry]) if input[:default_ancestry]
        input[:ancestry_feats] = input[:ancestry_feats].stringify_keys
        input[:ancestry_features] = input[:ancestry_feats].values.flatten.tally

        input[:data] =
          build_fresh_character(input.slice(:main_class, :ancestry_feats, :ancestry_features, :skip_guide).symbolize_keys)
      end

      def do_persist(input)
        character = ::Dc20::Character.create!(input.slice(:user, :name, :data))

        attach_ancestry_feats(character, input[:ancestry_feats].values.flatten)
        refresh_feats.call(character: character)
        initialize_resources(character)

        { result: character }
      end

      def initialize_resources(character)
        sheet = character.decorator
        character.data.mana_points = { 'current' => sheet.mana_points.fetch('max') }
        character.data.stamina_points = { 'current' => sheet.stamina_points.fetch('max') }
        character.save! if character.changed?
      end

      def build_fresh_character(data)
        Dc20Character::BaseBuilder.new.call(result: data)
          .then { |result| Dc20Character::ClassBuilder.new.call(result: result) }
      end

      def attach_ancestry_feats(character, feat_slugs)
        ::Dc20::Feat.where(origin: 'ancestry', slug: feat_slugs).find_each do |feat|
          add_feat.call({ character: character, feat: feat, with_subfeats: true })
        end
      end
    end
  end
end
