# frozen_string_literal: true

module CharactersContext
  module Dc20
    module EpicBoons
      class AddCommand < BaseCommand
        include Deps[add_feat: 'commands.characters_context.dc20.feats.add']

        use_contract do
          params do
            required(:character).filled(type?: ::Dc20::Character)
            required(:boon_id).filled(:string)
            optional(:option).filled(:string)
          end
        end

        private

        def lock_key(input) = input[:character].update_lock_key
        def lock_time = 0

        def validate_content(input)
          boon = ::Dc20::Feat.epic_boons.find_by(id: input[:boon_id])
          unless boon&.available_boon?(input[:character].reload.data) && valid_option?(boon, input[:option])
            return [I18n.t('validation_error')]
          end

          input[:boon] = boon
          nil
        end

        def valid_option?(boon, option)
          boon.options.present? ? boon.options.key?(option) : option.nil?
        end

        def do_persist(input)
          character = input[:character]
          boon = input[:boon]

          data = character.data
          ::Dc20::Character.transaction do
            data.epic_boon_points -= 1
            data.epic_boons += [{ 'slug' => boon.slug, 'option' => input[:option] }.compact]
            grant_talent(data, input[:option]) if boon.slug == 'epic_talent'
            add_feat.call(character: character, feat: boon).fetch(:result)
            character.save!
          end

          { result: character }
        end

        def grant_talent(data, option)
          data.talent_points += 1
          case option
          when 'attribute' then data.attribute_points += 1
          when 'skill' then data.skill_points += 4
          when 'ancestry' then data.ancestry_points += 2
          end
        end
      end
    end
  end
end
