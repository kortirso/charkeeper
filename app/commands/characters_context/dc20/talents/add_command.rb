# frozen_string_literal: true

module CharactersContext
  module Dc20
    module Talents
      class AddCommand < BaseCommand
        include Deps[
          refresh_feats: 'services.characters_context.dc20.refresh_feats',
          add_feat: 'commands.characters_context.dc20.feats.add'
        ]

        use_contract do
          params do
            required(:character).filled(type?: ::Dc20::Character)
            required(:talent).filled(type?: ::Dc20::Feat)
            optional(:feat).maybe(type?: ::Dc20::Feat)
            optional(:picks).array(:string)
            optional(:paragon).filled(:bool)
            optional(:additional).filled(:bool)
          end
        end

        private

        def lock_key(input) = input[:character].update_lock_key
        def lock_time = 0

        def validate_content(input)
          rules = ::Dc20::TalentRules.new(input[:character].reload)
          [I18n.t('validation_error')] unless rules.valid?(input)
        end

        def do_persist(input)
          character = input[:character]

          ActiveRecord::Base.transaction do
            record_choice(character.data, input)
            attach_talent(character, input[:talent])
            character.save!
            add_feat.call(character: character, feat: input[:feat], with_subfeats: true) if input[:feat]
            refresh_feats.call(character: character) if input[:talent].slug == 'expanded_boon'
          end

          { result: :ok }
        end

        def record_choice(data, input)
          talent = input[:talent]
          picks = input.fetch(:picks, [])
          data.talent_choices += [choice_details(data, input)]
          data.selected_talents = data.selected_talents.merge(talent.id => data.selected_talents[talent.id].to_i + 1)
          data.selected_additional_talents += 1 if input[:additional]
          apply_points(data, talent, picks)
        end

        def choice_details(data, input)
          talent = input[:talent]
          picks = input.fetch(:picks, [])
          bonuses = ::Dc20::TalentOptions.new(data, talent).bonuses(picks)
          choice = {
            'talent_id' => talent.id, 'slug' => talent.slug, 'picks' => picks, 'choice_bonus' => bonuses.presence,
            'paragon' => input[:paragon], 'additional' => input[:additional]
          }
          choice.merge!(feature_details(input[:feat])) if input[:feat]
          choice.compact
        end

        def feature_details(feat)
          { 'feature_id' => feat.id, 'owner' => feat.origin_value, 'feature_level' => feat.conditions['level'] }
        end

        def apply_points(data, talent, picks)
          talent.info['rewrite']&.each { |key, value| data[key] = value }
          talent.info['increase']&.each { |key, value| data[key] += value }
          apply_origin_points(data, talent.slug, picks)
        end

        def apply_origin_points(data, slug, picks)
          case slug
          when 'origin_increase'
            data.attribute_points += picks.count('attribute')
            data.ancestry_points += 2 * picks.count('ancestry')
            data.skill_points += 4 * picks.count('skill')
          when 'sorcerous_origin_expansion'
            data.ancestry_points += 2 * (picks & %w[ancestral_bloodline improve_ancestral_bloodline]).size
          end
        end

        def attach_talent(character, talent)
          character.feats.create_with(
            ready_to_use: true, used_count: 0, limit_refresh: ::Dc20::Feat.limit_refreshes[talent.limit_refresh]
          ).find_or_create_by!(feat_id: talent.id)
        end
      end
    end
  end
end
