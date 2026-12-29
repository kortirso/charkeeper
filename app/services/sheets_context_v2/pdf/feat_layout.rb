# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    class FeatLayout
      TITLE = 14
      LINE = 10.5
      GAP = 8

      attr_reader :columns

      def initialize(rows, available, single_column: false)
        @available = available
        @columns = single_column ? [rows] : split(rows)
        columns.each { |column| allocate_lines(column) }
      end

      def height(row)
        fixed_height(row) + (LINE * row[:line_count])
      end

      def truncated?
        columns.any? { |column| column.any? { |row| row[:line_count] < row[:lines].size } }
      end

      def used_height
        columns.map { |column| column.sum { |row| height(row) } }.max
      end

      private

      def fixed_height(row)
        TITLE + GAP + (row[:details].present? ? LINE : 0) + (row[:notes] ? LINE : 0)
      end

      # Find the largest common description budget that fits in two ordered columns.
      def split(rows)
        return [rows] if rows.size == 1

        index = (rows.size + 1) / 2
        (0..rows.map { |row| row[:lines].size }.max).each do |limit|
          candidate = column_break(rows, limit)
          break unless candidate

          index = candidate
        end
        [rows.take(index), rows.drop(index)].reject(&:empty?)
      end

      def column_break(rows, limit)
        heights = rows.map { |row| fixed_height(row) + (LINE * [row[:lines].size, limit].min) }
        total = 0
        index = heights.index { |height| (total += height) > @available } || rows.size
        index if heights.drop(index).sum <= @available
      end

      # Short descriptions leave their unused space to longer ones.
      def allocate_lines(rows)
        remaining = [((@available - rows.sum { |row| fixed_height(row) }) / LINE).floor, 0].max
        rows.sort_by { |row| row[:lines].size }.each_with_index do |row, index|
          row[:line_count] = [row[:lines].size, remaining / (rows.size - index)].min
          remaining -= row[:line_count]
        end
      end
    end
  end
end
