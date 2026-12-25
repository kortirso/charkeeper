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
        result[:features] = item_features if params[:details]
        result
      end

      def item_features
        features = Array(@item.info['features'])
        return features.map { |feature| render_markdown(feature) } unless @item.is_a?(::Dc20::Item)

        group = @item.kind == 'focus' ? 'focus' : 'weapon'
        features.uniq.filter_map do |feature|
          next render_markdown(feature) if feature.is_a?(Hash)
          next if @item.kind == 'armor'

          text = I18n.t("tags.dc20.#{group}.#{feature}", default: nil)
          helpers.sanitize(text) if text
        end
      end

      def render_markdown(description)
        helpers.sanitize(markdown.call(value: translate(description), version: params[:version]))
      end
    end
  end
end
