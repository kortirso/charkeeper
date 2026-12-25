# frozen_string_literal: true

module CharactersContext
  module Dc20
    module WildForms
      class UpdateCommand < BaseCommand
        include Deps[
          add_feat: 'commands.characters_context.dc20.feats.add'
        ]

        use_contract do
          params do
            required(:wild_form).filled(type?: ::Dc20::WildForm)
            optional(:name).filled(:string, max_size?: 50)
            optional(:ancestry_features).hash
            optional(:additional_mana).filled(:integer, gteq?: 0)
          end
        end

        private

        def lock_key(input) = input[:wild_form].parent.update_lock_key
        def lock_time = 0

        def validate_content(input)
          input[:wild_form].reload if input[:wild_form].persisted?
          return unless input.key?(:ancestry_features) || input.key?(:additional_mana)

          form = input[:wild_form]
          data = form.data
          mana = input.fetch(:additional_mana, data.additional_mana)
          return [I18n.t('validation_error')] if mana >= (form.parent.data.level / 2.0).ceil

          validate_selection(input, data, mana)
        end

        def validate_selection(input, data, mana)
          counts = input.fetch(:ancestry_features, data.ancestry_features).stringify_keys.except('natural_weapon')
          return [I18n.t('validation_error')] unless valid_traits?(counts, mana)

          counts['natural_weapon'] = 1
          return [I18n.t('validation_error')] if changed_available_form?(data, counts, mana)

          input[:ancestry_features] = counts
          input[:additional_mana] = mana
          nil
        end

        def changed_available_form?(data, counts, mana)
          data.available && (mana != data.additional_mana || counts != data.ancestry_features)
        end

        def valid_traits?(counts, mana)
          traits = ::Dc20::Feat.wild_form_traits.where(slug: counts.keys).index_by(&:slug)
          selection = ::Dc20::TraitSelection.new(counts, traits, free_trait: 'natural_weapon')
          return false unless selection.valid? && selection.cost <= 2 + mana
          return false if counts.values_at('tiny_size', 'large_size').compact.sum > 1

          counts.values_at('precise_defensive', 'area_defensive').compact.sum <= 4
        end

        def do_prepare(input)
          input[:data] = input[:wild_form].data.attributes
          if input[:ancestry_features]
            input[:data]['ancestry_features'] = input[:ancestry_features]
            input[:data]['additional_mana'] = input[:additional_mana]
            reset_health(input) unless input[:wild_form].data.available
          end
        end

        def reset_health(input)
          maximum = 3 + input[:additional_mana] + input[:ancestry_features].fetch('healthy', 0)
          input[:data]['health'] = { 'current' => maximum, 'max' => maximum, 'temp' => 0 }
        end

        def do_persist(input)
          ::Dc20::WildForm.transaction do
            input[:wild_form].update!(input.slice(:name, :data))

            refresh_feats(input) if input.key?(:ancestry_features)
          end

          { result: input[:wild_form] }
        end

        def refresh_feats(input) # rubocop: disable Metrics/AbcSize
          input[:wild_form].feats.joins(:feat).where.not(feats: { slug: input[:ancestry_features].keys }).destroy_all

          existing_slugs = input[:wild_form].feats.joins(:feat).pluck('feats.slug')
          ::Dc20::Feat.wild_form_traits.where(slug: (input[:ancestry_features].keys - existing_slugs)).find_each do |feat|
            add_feat.call({ character: input[:wild_form], feat: feat })
          end
        end
      end
    end
  end
end
