# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Pathfinder2
      class Equipment < SheetsContextV2::Pdf::Equipment
        private

        def label(key)
          I18n.t(key, scope: 'services.sheets_context_v2.pathfinder2')
        end

        def weight(item)
          item.data.weight&.zero? ? label(:light) : super
        end

        # Match the v2 equipment tab: ten light items across all carried locations make one Bulk.
        def carried_weight
          light = 0
          bulk = items.sum do |entry|
            amount = CARRIED.sum { |location| entry.states[location].to_i }
            weight = entry.item.data.weight
            light += amount if weight&.zero?
            amount * weight.to_i
          end
          bulk + (light / 10)
        end
      end
    end
  end
end
