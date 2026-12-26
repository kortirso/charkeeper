# frozen_string_literal: true

module CharactersContext
  module Dc20
    module Potions
      class ConsumeCommand < BaseCommand
        include Deps[
          update_character: 'commands.characters_context.dc20.update',
          update_item: 'commands.characters_context.items.update'
        ]

        use_contract do
          params do
            required(:character).filled(type?: ::Dc20::Character)
            required(:character_item).filled(type?: ::Character::Item)
            required(:from_state).filled(:string)
          end
        end

        private

        def validate_content(input)
          link = input[:character_item]
          return [I18n.t('validation_error')] unless link.character_id == input[:character].id && link.item.kind == 'potion'

          input[:amount] = link.item.info.dig('consume', 0, 'formula').to_i
          [I18n.t('validation_error')] unless input[:amount].positive?
        end

        def do_persist(input)
          link = input[:character_item]
          link.with_lock do
            state = input[:from_state]
            amount = link.states[state].to_i
            next error unless amount.positive?

            result = update_character.call(character: input[:character].reload, healing: { amount: input[:amount] })
            next result if result[:errors]

            consume(link, state, amount)
            { result: 'ok' }
          end
        end

        def consume(link, state, amount)
          update_item.call(character_item: link, states: link.states.merge(state => amount - 1)).fetch(:result)
        end

        def error
          errors = [I18n.t('validation_error')]
          { errors: errors, errors_list: errors }
        end
      end
    end
  end
end
