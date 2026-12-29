# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Dnd
      class Template < Document
        include AbilityTiles

        CLASSIC_COLUMNS = { rank: 32, name: 171, school: 84, source: 78, attack: 50, dc: 50, marks: TRACK_WIDTH }.freeze

        private

        def spell_columns
          @classic ? CLASSIC_COLUMNS : super
        end

        def spell_label(key)
          case key
          when :school, :source, :slots then label("dnd.#{key}")
          when :rank then label('dnd.short_level')
          when :cost then I18n.t('services.sheets_context.dnd.spells.action')
          when :defense then I18n.t('services.sheets_context.dnd.spells.hit')
          when :target then I18n.t('services.sheets_context.dnd.spells.comp')
          else super
          end
        end

        def overview(sheet)
          @classic = sheet.classic?
          grid(sheet.abilities, 70, 60) { |item| ability_tile(item) }
          region(0, 146, 222, 594) { checks(sheet) }
          region(240, 146, bounds.width - 240, 594) { combat(sheet) }
        end

        def checks(sheet)
          region(0, 0, bounds.width, 390) { check_list(label(:skills), sheet.skills) }
          heading(label('dnd.passive'), 401)
          compact_stats(sheet.passive, 422, 36)
          hit_dice(sheet.hit_dice)
          heading(label('dnd.death'), 542)
          grid(sheet.death_saves, 564, 26) { |name, count| death_track(name, count) }
        end

        def hit_dice(dice)
          return if dice.empty?

          heading(label('dnd.hit_dice'), 469)
          grid(dice, 490, 42) do |title, current, maximum|
            width = bounds.width
            box(0, 0, width, 42, TINT)
            cell(title, 0, 2, width, 13, size: 8, color: MUTED, align: :center)
            cell(current, 0, 15, width / 2, 22, size: 14, color: 'B8B8B8', align: :right)
            cell("/ #{maximum}", (width / 2) + 3, 17, (width / 2) - 3, 21, size: 9)
          end
        end

        def death_track(name, count)
          cell(name, 0, 0, bounds.width - 53, 26)
          stroke_color MUTED
          fill_color 'C2C2C2'
          3.times do |index|
            center = [bounds.width - 44 + (index * 17), 13]
            fill_circle(center, 5) if index < count
            stroke_circle(center, 5)
          end
        end
      end
    end
  end
end
