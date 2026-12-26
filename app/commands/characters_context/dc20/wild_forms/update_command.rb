# frozen_string_literal: true

module CharactersContext
  module Dc20
    module WildForms
      class UpdateCommand < BaseCommand
        include Deps[
          add_feat: 'commands.characters_context.dc20.feats.add'
        ]

        SETTINGS = %i[ancestry_features additional_mana skill_choices small rebirth].freeze

        use_contract do
          params do
            required(:wild_form).filled(type?: ::Dc20::WildForm)
            optional(:name).filled(:string, max_size?: 50)
            optional(:ancestry_features).hash
            optional(:small).filled(:bool)
            optional(:rebirth).filled(:bool)
            optional(:skill_choices).array(:string)
            optional(:additional_mana).filled(:integer, gteq?: 0)
          end
        end

        private

        def lock_key(input) = input[:wild_form].parent.update_lock_key
        def lock_time = 0

        def validate_content(input)
          form = input[:wild_form]
          form.reload if form.persisted?
          return unless input.keys.intersect?(SETTINGS)

          settings = form.data.attributes.symbolize_keys.merge(input).slice(*SETTINGS)
          return [I18n.t('validation_error')] unless valid_settings?(form, settings)
          return [I18n.t('validation_error')] if changed_available_form?(form.data, settings)

          input[:settings] = settings.stringify_keys
          nil
        end

        def changed_available_form?(data, settings)
          data.available && settings.any? { |key, value| data[key] != value }
        end

        def valid_settings?(form, settings)
          parent = form.parent
          limits = parent.decorator.wild_form_limits
          mana = settings[:additional_mana]
          return false if mana >= limits['mana']
          return false if settings[:rebirth] && (mana.positive? || !::Dc20::WildForm.rebirth?(parent.data))

          retired = retired_traits(form)
          counts = settings[:ancestry_features].stringify_keys.except('natural_weapon', *retired.keys)
          settings[:ancestry_features] = counts.merge(retired, 'natural_weapon' => 1)
          valid_budget?(limits, settings, counts)
        end

        def retired_traits(form)
          return {} if form.new_record?

          slugs = form.feats.joins(:feat).where("feats.info->>'retired' = 'true'").pluck('feats.slug')
          form.data.ancestry_features.slice(*slugs)
        end

        def valid_budget?(limits, settings, counts)
          selection = trait_selection(counts)
          return false unless valid_traits?(counts, selection)
          return false unless ::Dc20::WildFormData.valid_skills?(settings[:skill_choices], counts.fetch('skillful', 0))

          extra = selection.cost - 2 - settings[:additional_mana] - (settings[:rebirth] ? 4 : 0)
          settings[:requires_discount] = extra.positive?
          extra <= (settings[:rebirth] ? 0 : limits['extra_traits'])
        end

        def trait_selection(counts)
          traits = ::Dc20::Feat.wild_form_traits.where(slug: counts.keys).index_by(&:slug)
          ::Dc20Context::TraitSelection.new(counts, traits, free_trait: 'natural_weapon')
        end

        def valid_traits?(counts, selection)
          return false unless selection.valid?
          return false if counts.values_at('tiny_size', 'large_size').compact.sum > 1

          counts.values_at('precise_defensive', 'area_defensive').compact.sum <= 4
        end

        def do_prepare(input)
          input[:data] = input[:wild_form].data.attributes
          return unless input[:settings]

          input[:data].merge!(input[:settings])
          return if input[:wild_form].data.available

          data = input[:data]
          maximum = 3 + data['additional_mana'] + data['ancestry_features'].fetch('healthy', 0)
          data['health'] = { 'current' => maximum, 'max' => maximum, 'temp' => 0 }
        end

        def do_persist(input)
          ::Dc20::WildForm.transaction do
            input[:wild_form].update!(input.slice(:name, :data))

            refresh_feats(input[:wild_form], input[:settings]['ancestry_features'].keys) if input[:settings]
          end

          { result: input[:wild_form] }
        end

        def refresh_feats(form, slugs)
          links = form.feats.joins(:feat)
          links.where.not(feats: { slug: slugs }).destroy_all
          ::Dc20::Feat.wild_form_traits.where(slug: slugs - links.pluck('feats.slug')).find_each do |feat|
            add_feat.call({ character: form, feat: feat })
          end
        end
      end
    end
  end
end
