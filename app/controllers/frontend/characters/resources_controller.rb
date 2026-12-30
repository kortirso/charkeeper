# frozen_string_literal: true

module Frontend
  module Characters
    class ResourcesController < Frontend::BaseController
      include Deps[
        refresh_resource: 'commands.resources_context.refresh'
      ]

      before_action :find_character
      before_action :find_resource, only: %i[update]

      def update
        case refresh_resource.call(resource_params.merge({ resource: @resource }))
        in { errors: errors, errors_list: errors_list } then unprocessable_response(errors, errors_list)
        else only_head_response
        end
      end

      private

      def find_character
        @character = authorized_scope(Character.all).find(params.expect(:character_id))
      end

      def find_resource
        @resource = @character.resources.find(params.expect(:id))
      end

      def resource_params
        params.require(:resource).permit!.to_h
      end
    end
  end
end
