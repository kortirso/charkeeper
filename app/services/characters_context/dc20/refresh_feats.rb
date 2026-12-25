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
        multiclass = ::Dc20::Feat.where(id: existing_ids, origin: %w[class class_flavor])
          .where.not(origin_value: character.data.main_class).pluck(:id)
        super(character, existing_ids - multiclass, available_feats)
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
        return unless match_by_selected_feats?(conditions['selected_feature'], selected_feats)
        return unless match_by_main_class?(conditions['main_class'], character)

        item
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
        ::Dc20::Feat.where(origin_value: [data.main_class, data.subclass, character.id].flatten.compact.uniq)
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
