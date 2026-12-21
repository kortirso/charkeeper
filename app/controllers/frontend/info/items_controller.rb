# frozen_string_literal: true

module Frontend
  module Info
    class ItemsController < Frontend::BaseController
      include Deps[markdown: 'markdown']
      include TranslateHelper

      before_action :find_item

      def show
        render json: data, status: :ok
      end

      private

      def find_item
        @item = Item.find(params.expect(:id))
      end

      def data
        result = { value: render_markdown(@item.description) }
        result[:features] = Array(@item.info['features']).map { |feature| render_markdown(feature) } if params[:details]
        result
      end

      def render_markdown(description)
        helpers.sanitize(markdown.call(value: translate(description), version: params[:version]))
      end
    end
  end
end
