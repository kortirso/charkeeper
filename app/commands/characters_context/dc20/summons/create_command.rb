# frozen_string_literal: true

module CharactersContext
  module Dc20
    module Summons
      class CreateCommand < BaseCommand
        include Deps[
          add_feat: 'commands.characters_context.dc20.feats.add'
        ]

        use_contract do
          params do
            required(:parent).filled(type?: Character)
            required(:name).filled(:string, max_size?: 50)
            required(:kind).filled(:string)
            optional(:ancestry_features).hash
          end
        end

        private

        def validate_content(input)
          kind = input[:kind]
          if ::Dc20::Summon.config['kinds'].key?(kind) && ::Dc20::Summon.valid_traits?(kind, input.fetch(:ancestry_features, {}))
            return
          end

          [I18n.t('validation_error')]
        end

        def do_prepare(input)
          input[:user] = input[:parent].user
          input[:type] = 'Dc20::Summon'
          input[:data] = {
            kind: input[:kind],
            ancestry_features: input.fetch(:ancestry_features, {}).transform_values(&:to_i)
          }
        end

        def do_persist(input)
          summon = ::Dc20::Summon.create!(input.except(:kind, :ancestry_features))

          { result: summon }
        end
      end
    end
  end
end
