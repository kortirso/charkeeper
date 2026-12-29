# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    class RowLayout
      attr_reader :rows, :height, :extra, :overflow_height

      def self.attacks(rows, available)
        new(rows, available, heights: 14..22, details: 10, overflow: 13)
      end

      def self.spells(rows, available)
        new(rows, available, heights: 13..20, details: 9, overflow: 15)
      end

      def initialize(items, available, heights:, details:, overflow:)
        @details = details
        @rows = fit(items, available, heights.min)
        @overflow_height = 0
        if @rows.size < items.size
          @overflow_height = overflow
          available -= overflow
          @rows = fit(items, available, heights.min)
        end
        @extra = items.size - @rows.size
        @height = row_height(available, heights.max) if @rows.any?
      end

      def height_of(row)
        height + additional_height(row)
      end

      private

      def row_height(available, maximum)
        space = available - rows.sum { |row| additional_height(row) }
        [space.to_f / rows.size, maximum].min
      end

      def fit(items, available, minimum)
        used = 0
        items.take_while do |row|
          used += minimum + additional_height(row)
          used <= available
        end
      end

      def additional_height(row)
        row[:details].present? ? @details : 0
      end
    end
  end
end
