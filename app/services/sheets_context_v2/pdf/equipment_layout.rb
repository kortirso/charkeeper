# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    class EquipmentLayout
      HEADER_HEIGHT = 17
      GROUP_GAP = 8
      NOTE_HEIGHT = 9
      ROW_HEIGHTS = (13..19)

      attr_reader :groups, :row_height, :shown

      def initialize(rows, available)
        locations = rows.group_by { |row| row[:location] }
        ROW_HEIGHTS.reverse_each do |height|
          @row_height = height
          fit_groups(locations, available)
          break if shown == rows.size
        end
      end

      def height_of(row)
        row_height + (row[:notes] ? NOTE_HEIGHT : 0)
      end

      private

      def fit_groups(locations, available)
        @groups = []
        @shown = 0
        locations.each do |location, rows|
          columns = fit_columns(rows, available - HEADER_HEIGHT)
          break if columns.empty?

          height = HEADER_HEIGHT + columns.map { |column| column_height(column) }.max
          groups << { location: location, columns: columns, height: height }
          count = columns.sum(&:size)
          @shown += count
          break if count < rows.size

          available -= height + GROUP_GAP
        end
      end

      def column_height(rows)
        rows.sum { |row| height_of(row) }
      end

      # Fit the longest prefix first, then balance both columns without reordering items.
      def fit_columns(rows, available)
        left = fit_column(rows, available)
        right = fit_column(rows.drop(left.size), available)
        difference = column_height(left) - column_height(right)
        while left.any? && difference > height_of(left.last)
          difference -= 2 * height_of(left.last)
          right.unshift(left.pop)
        end
        [left, right].reject(&:empty?)
      end

      def fit_column(rows, available)
        rows.take_while do |row|
          available -= height_of(row)
          available >= 0
        end
      end
    end
  end
end
