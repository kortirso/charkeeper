# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Cthulhu7
      class Sheet < BaseSheet
        BIOGRAPHY = %i[description ideology people locations treasure traits scars phobias tomes strange].freeze

        def system = 'Call of Cthulhu 7e'

        def identity = { name: character.name, avatar: character.avatar }

        def abilities
          character.class.abilities.map do |key, config|
            [translate(config['name']), *thresholds(data.abilities[key])]
          end
        end

        def resources
          [
            [label(:health), data.health, stats.health_max], [label(:sanity), data.sanity, stats.sanity_max],
            [label(:luck), data.luck, data.luck_max], [label(:magic), data.magic, stats.magic_max]
          ]
        end

        def metrics
          { speed: stats.speed, build: stats.build, damage_bonus: stats.damage_bonus }.map do |key, value|
            { label: label(key), value: value }
          end
        end

        def skills
          stats.skills.reject { |skill| skill[:hidden] }.sort_by do |skill|
            skill[:name].downcase.tr('ёáéíóúü', 'еaeiouu')
          end.map { |skill| [skill[:name], *thresholds(skill[:level]), skill[:improved]] }
        end

        def attacks
          stats.attacks.sort_by { |item| item[:ready_to_use] ? 0 : 1 }.map do |item|
            {
              name: item[:name], ready: item[:ready_to_use], bonus: "#{item[:attack_bonus]}%",
              damage: damage(item), range: item[:distance], attacks: item[:attacks]
            }
          end
        end

        def biography
          BIOGRAPHY.filter_map do |key|
            text = data.public_send(key)
            { title: label(key), description: text.squish } if text.present?
          end
        end

        def feats = ResourceFeats.new(character, stats.features)

        def equipment = Equipment.new(character)

        private

        def label(key)
          I18n.t(key, scope: 'services.sheets_context_v2.cthulhu7')
        end

        def thresholds(value)
          [value, value / 2, value / 5]
        end

        def damage(item)
          bonus = item[:damage_bonus]
          return super unless bonus.is_a?(String)

          "#{item[:damage]}+#{bonus}"
        end
      end
    end
  end
end
