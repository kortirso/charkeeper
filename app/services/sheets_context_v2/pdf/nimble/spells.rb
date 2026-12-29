# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Nimble
      class Spells
        include TranslateHelper

        def initialize(character, stats)
          @character = character
          @stats = stats
        end

        def empty? = @stats.spells.empty?

        def summaries
          fields = [[label(:dc), @stats.save_dc], [label(:tier), @stats.spell_level]]
          [{ name: label(:magic), fields: fields, slots: [] }]
        end

        def rows
          @rows ||= @stats.spells.map { |spell| row(spell) }.sort_by do |item|
            [item[:rank].to_i, item[:name].to_s.downcase.tr('ёáéíóúü', 'еaeiouu')]
          end
        end

        private

        def label(key)
          I18n.t(key, scope: 'services.sheets_context_v2.nimble', default: key.to_s)
        end

        def notes
          @notes ||= @character.feats.where(feat_id: @stats.spells.pluck(:id)).pluck(:feat_id, :notes).to_h
        end

        def row(spell)
          info = spell[:info]
          school = translate(::Nimble::Character.config.dig('schools', spell[:origin_value], 'name'))
          {
            rank: info['level'].to_i, name: spell[:title], school: school || spell[:origin_value],
            time: casting_time(info['time']), range: range_text(spell[:range]), target: target(info['target']),
            roll: roll(spell), details: details(spell)
          }
        end

        def range_text(value)
          "#{value} #{label(:squares)}" if value.to_i.positive?
        end

        def target(value)
          return if value.blank?

          value.is_a?(Hash) ? translate(value) : label(value.to_s)
        end

        def casting_time(value)
          amount, unit = value.to_s.split(',')
          return value unless unit

          "#{amount} #{label(unit)}"
        end

        def roll(spell)
          return if spell[:info]['roll_type'] == 'text' || spell[:damage].blank?

          bonus = spell[:damage_bonus].to_i
          "#{spell[:damage]}#{'%+d' % bonus unless bonus.zero?}"
        end

        def details(spell)
          parts = []
          parts << label(:utility) if spell[:origin] == 'utility_spell'
          parts.concat(roll_tags(spell))
          parts << notes[spell[:id]]
          parts.compact_blank.join(' · ').presence
        end

        def roll_tags(spell)
          info = spell[:info]
          parts = []
          parts << label(:advantage) if info['advantage']
          parts << label(:no_miss) if info['can_miss'] == false
          parts << label(:no_crit) if info['critable'] == false
          parts << label(:vicious) if info['vicious'] || spell[:slug] == 'razor_wind'
          parts
        end
      end
    end
  end
end
