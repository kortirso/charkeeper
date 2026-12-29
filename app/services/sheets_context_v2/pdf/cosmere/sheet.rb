# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Cosmere
      class Sheet < BaseSheet
        def system = 'Cosmere'

        def abilities
          ::Cosmere::Character.abilities.keys.map do |key|
            { label: catalog('abilities', key), value: stats.modified_abilities[key] }
          end
        end

        def defenses
          %w[physical cognitive spiritual].map { |key| [label(key), stats.defense[key]] }
        end

        def metrics
          [
            [label(:deflect), stats.deflect], [label(:movement), feet(stats.movement)],
            [label(:senses), feet(stats.senses_range)], [label(:recovery), "d#{stats.recovery_die}"]
          ]
        end

        def resources
          [
            [label(:hp), data.health, stats.health_max], [label(:focus), data.focus, stats.focus_max],
            [label(:investiture), data.investiture, stats.investiture_max]
          ]
        end

        def details
          {
            tier: stats.tier, load: stats.load, money: loose_money, expertise: expertise.join(', ')
          }.compact_blank.map { |key, value| [label(key), value] }
        end

        def story
          [
            [[label(:purpose), [data.purpose]], [label(:goals), goals]],
            [[label(:obstacle), [data.obstacle]], [label(:connections), Array(data.connections).pluck('text')]]
          ]
        end

        def feats
          features = stats.features.map do |feature|
            description = Nokogiri::HTML.fragment(feature[:description].to_s).text
            feature.merge(description: description)
          end
          ResourceFeats.new(character, features)
        end

        def equipment
          @equipment ||= Equipment.new(character, capacity: stats.load)
        end

        private

        def decorate
          # Cosmere evaluates formula placeholders starting with this character API version.
          character.decorator(version: '0.4.34')
        end

        def identity_parts
          path = translate(::Cosmere::Character.paths_info(data.path)&.dig('name')) || homebrew(:paths, data.path)
          [path, character.ancestry_name, singer_form, *character.culture_names, character.setting_name].excluding('-')
        end

        def homebrew(group, key)
          item = Charkeeper::Container.resolve('cache.cosmere_names').fetch_item(key: group, id: key)
          translate(item&.dig(:name))
        end

        def singer_form
          return unless data.ancestry == 'singer'

          name = Config.data('cosmere', 'singer_forms').dig(data.singer_form, 'name')
          translate(name) || name
        end

        def expertise
          cultures = Array(data.expertises['culture']).filter_map { |key| homebrew(:cultures, key) }
          [*gear_expertise, *cultures, *Array(data.custom_expertises).pluck('name')].compact_blank
        end

        def gear_expertise
          items = data.expertises.values_at('weapon', 'armor').flatten.compact
          return [] if items.empty?

          names = available_gear.where(slug: items).pluck(:slug, :name).to_h
          items.map { |slug| translate(names[slug]) || slug }
        end

        def available_gear
          books = ::User::Book.where(user_id: character.user_id).select(:homebrew_book_id)
          shared = ::Homebrew::Book::Item.where(homebrew_book_id: books, itemable_type: 'Item').select(:itemable_id)
          gear = ::Cosmere::Item.where(kind: %w[armor weapon])
          gear.where(user_id: nil, external_source: nil).or(gear.where(user_id: character.user_id)).or(gear.where(id: shared))
        end

        def damage(item)
          return super unless item[:damage].to_s.match?(/\A\d+\z/)

          (item[:damage].to_i + item[:damage_bonus].to_i).to_s
        end

        def goals
          Array(data.goals).filter_map do |goal|
            "#{goal['counter'].to_i} / 3    #{goal['text']}" if goal['text'].present?
          end
        end

        def skill_rows(limit)
          return super if limit >= skill_count

          standard, custom = stats.skills.partition { |skill| !data.additional_skills.key?(skill[:slug]) }
          (standard + custom).take(limit)
        end

        def skill_rank(level)
          level if level.positive?
        end

        def attack_value(item) = signed(item[:attack_bonus])

        def attack_range(item) = feet(item[:distance] || 5)

        def feet(value)
          "#{value} #{label(:feet)}" if value
        end
      end
    end
  end
end
