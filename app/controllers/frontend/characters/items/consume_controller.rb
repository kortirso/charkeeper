# frozen_string_literal: true

module Frontend
  module Characters
    module Items
      class ConsumeController < Frontend::BaseController
        include Deps[
          consume_command: 'commands.characters_context.items.consume',
          consume_potion: 'commands.characters_context.dc20.potions.consume'
        ]
        include SerializeResource

        before_action :find_character
        before_action :find_character_item

        def create
          command = @character.is_a?(::Dc20::Character) ? consume_potion : consume_command
          case command.call(command_params)
          in { errors: errors, errors_list: errors_list } then unprocessable_response(errors, errors_list)
          in { result: result } then render json: { result: result }, status: :ok
          end
        end

        private

        def find_character
          @character = characters_relation.find(params.expect(:character_id))
        end

        def find_character_item
          @character_item = @character.items.find(params.expect(:item_id))
        end

        def characters_relation
          case params[:provider]
          when 'dnd5', 'dnd2024' then authorized_scope(Character.all).dnd
          when 'pathfinder2' then authorized_scope(Character.all).pathfinder2
          when 'daggerheart' then authorized_scope(Character.all).daggerheart
          when 'dc20' then authorized_scope(Character.all).dc20
          when 'nimble' then authorized_scope(Character.all).nimble
          else Character.none
          end
        end

        def command_params
          {
            character: @character,
            character_item: @character_item,
            from_state: params[:from_state]
          }
        end
      end
    end
  end
end
