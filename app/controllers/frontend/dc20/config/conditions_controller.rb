# frozen_string_literal: true

module Frontend
  module Dc20
    module Config
      class ConditionsController < Frontend::Dc20::BaseController
        include Deps[markdown: 'markdown']
        include TranslateHelper

        def index
          render json: { conditions: conditions }, status: :ok
        end

        private

        def conditions
          ::Config.data('dc20', 'conditions', version: '1.0.0').transform_values do |value|
            value.merge(
              'name' => translate(value['name']),
              'description' => markdown.call(value: translate(value['description']), version: '0.4.9')
            )
          end
        end
      end
    end
  end
end
