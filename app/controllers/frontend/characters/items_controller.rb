# frozen_string_literal: true

module Frontend
  module Characters
    class ItemsController < Frontend::BaseController
      include Deps[
        character_item_add: 'commands.characters_context.items.add',
        character_item_update: 'commands.characters_context.items.update'
      ]
      include SerializeRelation

      before_action :find_character
      before_action :find_character_item, only: %i[update]
      before_action :find_character_item_for_destroy, only: %i[destroy]

      def index
        render json: {
          items: relation_to_json(items, ::Characters::ItemSerializer, cache_options: cache_options),
          character_campaigns: character_campaigns
        }, status: :ok
      end

      def create
        case character_item_add.call(create_params)
        in { errors: errors, errors_list: errors_list } then unprocessable_response(errors, errors_list)
        else only_head_response
        end
      end

      def update
        case character_item_update.call(update_params.merge({ character_item: @character_item }))
        in { errors: errors, errors_list: errors_list } then unprocessable_response(errors, errors_list)
        else only_head_response
        end
      end

      def destroy
        @character_item.destroy
        only_head_response
      end

      private

      def character_campaigns
        @character.campaigns.hashable_pluck(:id, :name)
      end

      def cache_options
        return {} unless @character.equipment_updated_at

        { key: "character_items/#{@character.id}/#{@character.equipment_updated_at}/#{I18n.locale}/v3", expires_in: 24.hours }
      end

      def find_character
        @character = characters_relation.find(params.expect(:character_id))
      end

      def find_character_item
        @character_item = @character.items.find(params.expect(:id))
      end

      def find_character_item_for_destroy
        @character_item = @character.items.find(params.expect(:id))
      end

      def items
        @character.items.includes(item: :bonuses)
      end

      def create_params
        {
          character: @character,
          item: items_relation.find(params.expect(:item_id)),
          amount: params[:amount]
        }.compact
      end

      def update_params
        params.require(:character_item).permit!.to_h
      end

      def characters_relation # rubocop: disable Metrics/AbcSize
        case params[:provider]
        when 'dnd5', 'dnd2024' then authorized_scope(Character.all).dnd
        when 'pathfinder2' then authorized_scope(Character.all).pathfinder2
        when 'daggerheart' then authorized_scope(Character.all).daggerheart
        when 'dc20' then authorized_scope(Character.all).dc20
        when 'fallout' then authorized_scope(Character.all).fallout
        when 'cosmere' then authorized_scope(Character.all).cosmere
        when 'cthulhu7' then authorized_scope(Character.all).cthulhu7
        when 'nimble' then authorized_scope(Character.all).nimble
        else Character.none
        end
      end

      def items_relation
        case params[:provider]
        when 'dnd5', 'dnd2024' then ::Item.dnd
        when 'pathfinder2' then ::Item.pathfinder2
        when 'daggerheart' then ::Item.daggerheart
        when 'dc20' then ::Dc20::Item.current
        when 'fallout' then ::Item.fallout
        when 'cosmere' then ::Item.cosmere
        when 'nimble' then ::Item.nimble
        when 'cthulhu7' then ::Item.cthulhu7
        else []
        end
      end
    end
  end
end
