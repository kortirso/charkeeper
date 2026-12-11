# frozen_string_literal: true

module CharactersContext
  module Daggerheart
    module Upgrade
      class PerformCommand < BaseCommand
        include Deps[add_character_item: 'commands.characters_context.items.add']

        WEAPON_KINDS = ['primary weapon', 'secondary weapon'].freeze
        WEAPON_KEYS = %i[charm stone gem].freeze
        ARMOR_KINDS = %w[armor].freeze
        ARMOR_KEYS = %i[armor_stone].freeze

        use_contract do
          config.messages.namespace = :daggerheart_item_upgrade

          params do
            required(:character).filled(type?: ::Daggerheart::Character)
            required(:character_item).filled(type?: ::Character::Item)
            optional(:character_bonus).filled(type?: ::Character::Bonus)
            required(:name).filled(:string, max_size?: 50)
            required(:state).filled(:string)
            optional(:upgrades).hash
          end

          rule do
            base.failure(:empty) if values[:character_bonus].nil? && values[:upgrades].blank?
          end

          rule(:character_item, :upgrades) do
            item = values[:character_item].item

            # rubocop: disable Style/SoleNestedConditional
            if WEAPON_KINDS.include?(item.kind)
              key(:upgrades).failure(:invalid_key) if values[:upgrades].keys.any? { |key| WEAPON_KEYS.exclude?(key) }
            end

            if ARMOR_KINDS.include?(item.kind)
              key(:upgrades).failure(:invalid_key) if values[:upgrades].keys.any? { |key| ARMOR_KEYS.exclude?(key) }
            end
            # rubocop: enable Style/SoleNestedConditional
          end
        end

        private

        def do_prepare(input) # rubocop: disable Metrics/AbcSize
          input[:upgrades] ||= {}
          input[:attributes] =
            input[:character_item].item.attributes.except('id', 'name', 'slug', 'created_at', 'updated_at').merge(
              user_id: input[:character].user,
              slug: SecureRandom.uuid,
              name: { en: input[:name], ru: input[:name] }
            )

          apply_character_bonus(input)
          input[:upgrades].each do |key, value|
            case key
            when :gem then update_by_gem(input, value)
            else update_by_feature(input, value)
            end
          end

          input[:states] =
            input[:character_item].states.merge({ input[:state] => input[:character_item].states[input[:state]] - 1 })
        end

        def do_persist(input)
          result = ActiveRecord::Base.transaction do
            item = ::Daggerheart::Item.create!(input[:attributes])
            add_character_item.call(character: input[:character], item: item, state: input[:state])
            update_old_item(input)
            remove_upgrades(input)
            deactivate_character_bonus(input)
            item
          end

          { result: result }
        end

        def apply_character_bonus(input)
          return unless input[:character_bonus]

          input[:attributes].deep_merge!('modifiers' => input[:character_bonus].value)
        end

        def deactivate_character_bonus(input)
          input[:character_bonus]&.update!(enabled: false)
        end

        def update_by_gem(input, value)
          upgrade = ::Daggerheart::Item.where(kind: 'upgrade').find_by(id: value)
          return unless upgrade

          input[:attributes].deep_merge!('info' => { 'trait' => upgrade.info['trait'] }) if upgrade.info['trait']
          input[:attributes].deep_merge!('modifiers' => upgrade.modifiers) if upgrade.modifiers&.any?
        end

        def update_by_feature(input, value)
          upgrade = ::Daggerheart::Item.where(kind: 'upgrade').find_by(id: value)
          return unless upgrade

          if upgrade.info['feature']
            features = input.dig(:attributes, 'info', 'features') || []
            features = [features] if features.is_a?(Hash)
            input[:attributes].deep_merge!(
              'info' => { 'features' => features.push(upgrade.info['feature']) }
            )
          end
          input[:attributes].deep_merge!('modifiers' => upgrade.modifiers) if upgrade.modifiers&.any?
        end

        def update_old_item(input)
          return input[:character_item].destroy if input[:states].values.sum.zero?

          input[:character_item].update(states: input[:states])
        end

        def remove_upgrades(input) # rubocop: disable Metrics/AbcSize
          input[:upgrades].values.each do |item_id|
            item = input[:character].items.find_by(item_id: item_id)
            next unless item

            total_count = item.states.values.sum
            next if total_count.zero?
            next item.destroy if total_count == 1

            state, value = item.states.find { |_, value| value.positive? }
            next unless state

            item.update!(states: item.states.merge({ state => value - 1 }))
          end
        end
      end
    end
  end
end
