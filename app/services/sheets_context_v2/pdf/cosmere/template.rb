# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Cosmere
      class Template < Document
        include Story

        private

        def overview(sheet)
          stat_grid(sheet.abilities, 70, 50)
          compact_stats(sheet.defenses, 125, 35)
          @story = story_columns(sheet.story)
          height = overview_height(sheet.skill_count)
          region(0, 176, 222, height) { skills(sheet) }
          region(240, 176, bounds.width - 240, height) { battle(sheet) }
          draw_story(192 + height) unless @separate_story
        end

        def overview_height(skill_count)
          story_height = @story.map { |column| column.sum { |section| section[:height] } }.max
          available = 566 - story_height - 16
          @separate_story = story_height.positive? && available < [364, 21 + (skill_count * 16)].max
          @separate_story || story_height.zero? ? 566 : available
        end

        def skills(sheet)
          limit = ((bounds.height - 21) / 16).floor
          count = sheet.skill_count
          extra = count > limit ? count - limit + 1 : 0
          height = draw_skills(sheet.skills(limit: count - extra), extra)
          return if extra.zero?

          cell(label(:more, count: extra), 0, height, bounds.width, 16, align: :right)
        end

        def draw_skills(rows, extra)
          height = [bounds.height - (extra.positive? ? 16 : 0), 21 + (rows.size * 26)].min
          region(0, 0, bounds.width, height) { check_list(label(:skills), rows) }
          height
        end

        def battle(sheet)
          heading(label(:resources))
          resource_grid(sheet.resources, 22, 62)
          compact_stats(sheet.metrics, 90, 34)
          combat_summary(sheet)
        end

        def combat_summary(sheet)
          details = sheet.details
          available = bounds.height - 150 - (details.size * 17)
          height = attack_table(sheet.attacks, 140, available)
          detail_rows(details, 150 + height, 17)
        end

        def additional_page(name, system, _sheet)
          return unless @separate_story

          start_new_page
          draw_story(0)
          footer(name, system)
        end
      end
    end
  end
end
