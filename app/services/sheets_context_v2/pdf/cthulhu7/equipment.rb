# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Cthulhu7
      class Equipment < Pdf::Equipment
        def summary
          rows.group_by { |item| item[:location] }.map do |location, items|
            { label: location, value: items.sum { |item| item[:quantity] } }
          end
        end

        private

        def item_value(_item) = {}
      end
    end
  end
end
