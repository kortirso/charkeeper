# frozen_string_literal: true

module CharactersContext
  module Dc20
    module WildForms
      class CreateCommand < BaseCommand
        include Deps[
          update_wild_form: 'commands.characters_context.dc20.wild_forms.update'
        ]

        use_contract do
          params do
            required(:parent).filled(type?: Character)
            required(:name).filled(:string, max_size?: 50)
            optional(:ancestry_features).hash
            optional(:small).filled(:bool)
            optional(:rebirth).filled(:bool)
            optional(:skill_choices).array(:string)
            optional(:additional_mana).filled(:integer, gteq?: 0)
          end
        end

        private

        def do_persist(input)
          wild_form = ::Dc20::WildForm.new(parent: input[:parent], user: input[:parent].user, name: input[:name])

          update_wild_form.call(input.except(:parent, :name).reverse_merge(wild_form: wild_form, ancestry_features: {}))
        end
      end
    end
  end
end
