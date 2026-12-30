# frozen_string_literal: true

module Frontend
  module Characters
    class CustomResourcesController < Frontend::BaseController
      include Deps[
        add_resource: 'commands.resources_context.add'
      ]

      before_action :find_character
      before_action :find_custom_resource, only: %i[destroy]

      def create
        case add_resource.call(resource_params.merge({ resourceable: @character }))
        in { errors: errors, errors_list: errors_list } then unprocessable_response(errors, errors_list)
        in { result: result }
          resource = result.character_resources.first
          render json: {
            custom_resource: {
              id: resource.id,
              value: resource.value,
              custom_resources_name: result.name,
              custom_resources_max_value: result.max_value,
              custom_resources_id: result.id,
              custom_resources_kind: result.kind
            }
          }, status: :created
        end
      end

      def destroy
        @custom_resource.destroy
        only_head_response
      end

      private

      def find_character
        @character = authorized_scope(Character.all).find(params.expect(:character_id))
      end

      def find_custom_resource
        @custom_resource = @character.custom_resources.find(params.expect(:id))
      end

      def resource_params
        params.require(:resource).permit!.to_h
      end
    end
  end
end
