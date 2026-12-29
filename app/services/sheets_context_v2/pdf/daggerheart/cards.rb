# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Daggerheart
      class Cards < Feats
        def initialize(character, features, domains, selected)
          @domains = domains
          sorted = features.sort_by do |item|
            key = item[:origin_value]
            [item[:ready] ? 0 : 1, selected.include?(key) ? 0 : 1, domains[key] || key, item[:level].to_i, item[:title].to_s]
          end
          super(character, sorted)
        end

        def ready_count
          @ready_count ||= @features.count { |item| item[:ready] }
        end

        def groups(limit)
          items = rows(limit)
          { loadout: items.take(ready_count), vault: items.drop(ready_count) }.reject { |_, group| group.empty? }
        end

        private

        def row(feature, note)
          result = super
          info = feature[:info]
          result[:details] = [metadata(feature, info), result[:details]].compact_blank.join(' · ')
          recall = "#{label(:recall)} #{info['recall']}" if info['recall']
          result[:cost] = [result[:cost], recall].compact_blank.join(' · ')
          result
        end

        def metadata(feature, info)
          domain = @domains[feature[:origin_value]] || feature[:origin_value]
          type = label(info['type']) if info['type'].present?
          ["#{domain} #{feature[:level]}", type].compact_blank.join(' · ')
        end
      end
    end
  end
end
