# frozen_string_literal: true

module CharactersContext
  module Dc20
    class RefreshFeats < CharactersContext::RefreshFeats
      include Deps[
        add_feat: 'commands.characters_context.dc20.feats.add'
      ]

      REQUIRED_ATTRIBUTES = %i[id user_id slug conditions origin origin_value limit_refresh exclude tokens info].freeze

      private

      def remove_not_available_feats(character, existing_ids, available_feats)
        # A multiclass talent grants individual features outside the primary class progression.
        multiclass = ::Dc20::Feat.class_features.or(::Dc20::Feat.where(origin: 'class_flavor'))
          .where(id: existing_ids).where.not(origin_value: character.data.main_class)
          .where("conditions->>'choice' IS NULL").pluck(:id)
        acquired = character.data.talent_choices.pluck('feature_id').compact
        super(character, existing_ids - multiclass - acquired, available_feats)
        remove_unused_choices(character, available_feats)
      end

      def remove_unused_choices(character, available_feats)
        choices = ::Dc20::Feat.where("conditions->>'choice' IS NOT NULL").select(:slug)
        character.feats.where(prepared_by: choices).where.not(prepared_by: available_feats.pluck(:slug)).delete_all
      end

      def remove_redundant_feats(...); end

      def exclude_origins_from_remove
        ::Dc20::Feat::SELECTABLE_ORIGINS
      end

      def filter_available_feats(character)
        selected_feats = find_selected_feats(character)
        feats(character).select(*REQUIRED_ATTRIBUTES).filter_map do |item|
          filter_feat(item, character, selected_feats)
        end
      end

      def filter_feat(item, character, selected_feats)
        conditions = item.conditions
        return unless match_by_level?(item, character.data.level)

        return pact_feature(item, character.data) if item.slug.to_s.start_with?('improved_pact_')

        choices = feature_choices(character.data, conditions['choice'], selected_feats)
        return unless match_by_selected_feats?(conditions['selected_feature'], choices)
        return unless match_by_main_class?(conditions['main_class'], character)

        item
      end

      def pact_feature(item, data)
        boon = item.conditions['selected_feature']
        return item if data.improved_pacts.include?(boon)

        item if data.main_class == 'warlock' && data.selected_features['pact_boon'] == boon
      end

      def feature_choices(data, parent, selected)
        return selected unless parent
        return data.pact_boons if parent == 'pact_boon'

        Array(data.selected_features[parent])
      end

      def match_by_level?(item, level)
        return false if level < 3 && item.origin.in?(%w[subclass subclass_flavor])

        level >= item.conditions['level'].to_i
      end

      def match_by_selected_feats?(condition, selected_feats)
        return true unless condition
        return false if ([condition] - selected_feats).any?

        true
      end

      def match_by_main_class?(condition, character)
        return true unless condition

        character.data.main_class == condition
      end

      def find_selected_feats(character)
        character.data.selected_features.values.flatten
      end

      def feats(character)
        data = character.data
        parents = data.selected_features.keys & ::Dc20::FeatureChoices::PARENTS
        parents |= ['pact_boon'] if data.pact_boons.any?
        ::Dc20::Feat.where(origin_value: [data.main_class, data.subclass, character.id].compact)
          .or(::Dc20::Feat.where("conditions->>'choice' IN (?)", parents))
          .or(
            ::Dc20::Feat.where(origin: 'base_ancestry', origin_value: data.ancestries)
          ).where.not(origin: exclude_origins_from_remove)
      end

      def add_new_available_feats(character, available_feats, existing_ids)
        available_feats.each do |item|
          next if item.id.in?(existing_ids) || item.retired?
          next if item.origin.in?(%w[class class_flavor]) && item.conditions['level'] == 2

          add_feat.call({ character: character, feat: item, with_subfeats: true })
        end
      end
    end
  end
end
