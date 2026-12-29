# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Fate
      class Stunts
        def initialize(stats, approaches)
          @key = approaches ? 'approach' : 'skill'
          @stunts = stats.stunts.reject { |stunt| stunt.key?(@key) && stunt[@key].nil? }
          entries = approaches ? stats.approaches : stats.skills
          @entries = entries.index_by { |entry| entry[:slug] }
        end

        delegate :size, :empty?, to: :@stunts

        def rows(limit)
          @stunts.take(limit).map do |stunt|
            { title: stunt['title'], description: stunt['markdown'].to_s.squish, cost: bonus(stunt) }
          end
        end

        private

        def bonus(stunt)
          entry = @entries[stunt[@key]]
          value = entry&.dig(:level).to_i + 2
          [entry&.dig(:name), '%+d' % value].compact.join(' ')
        end
      end
    end
  end
end
