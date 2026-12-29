# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    class Equipment
      include TranslateHelper

      CARRIED = %w[hands equipment backpack].freeze
      LOCATIONS = [*CARRIED, 'storage'].freeze

      def initialize(character, capacity: nil)
        @character = character
        @capacity = capacity
      end

      def summary
        coins + [{ label: label(:load), value: "#{carried_weight} / #{@capacity}" }]
      end

      def coins
        gold, rest = character.data.money.to_i.divmod(100)
        silver, copper = rest.divmod(10)
        { gold: gold, silver: silver, copper: copper }.map do |key, amount|
          { label: I18n.t(key, scope: 'services.sheets_context.gold'), value: amount }
        end
      end

      def rows
        @rows ||= LOCATIONS.flat_map do |location|
          items.filter_map do |entry|
            quantity = entry.states[location].to_i
            next unless quantity.positive?

            {
              location: I18n.t(location, scope: 'services.sheets_context.equipments'),
              name: name(entry), quantity: quantity, **item_value(entry.item),
              charges: charges(entry), notes: entry.notes.to_s.squish.presence
            }
          end
        end
      end

      private

      attr_reader :character

      def items
        @items ||= character.items.includes(:item).sort_by do |entry|
          [name(entry).to_s.downcase.tr('ёáéíóúü', 'еaeiouu'), entry.id]
        end
      end

      def name(entry)
        entry.name.presence || translate(entry.item.name)
      end

      def item_value(item)
        { weight: weight(item) }
      end

      def weight(item)
        item.data.weight
      end

      def carried_weight
        total = items.sum do |entry|
          quantity = CARRIED.sum { |location| entry.states[location].to_i }
          quantity * entry.item.data.weight.to_f
        end
        total.round(2)
      end

      def charges(entry)
        return if entry.charges.nil?

        [entry.charges, entry.item.charges].compact.join(' / ')
      end
    end
  end
end
