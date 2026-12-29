# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Pathfinder2
      class Template < Document
        SKILL_LIMIT = 26

        private

        def overview(sheet)
          stat_grid(sheet.abilities, 70, 53)

          region(0, 141, 222, 599) { checks(sheet) }
          region(240, 141, bounds.width - 240, 599) { combat(sheet) }
        end

        def checks(sheet)
          region(0, 0, bounds.width, 87) { check_list(label(:saves), sheet.saves) }
          skill_list(sheet.skills(limit: SKILL_LIMIT), sheet.skill_count)
        end

        def skill_list(skills, total)
          extra = total - skills.size
          bottom = bounds.height - (extra.positive? ? 15 : 0)
          region(0, 103, bounds.width, bottom - 103) { check_list(label(:skills), skills) }
          return unless extra.positive?

          cell(label(:more, count: extra), 0, bottom, bounds.width, 14, size: 7.5, align: :right)
        end
      end
    end
  end
end
