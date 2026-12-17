# frozen_string_literal: true

module Frontend
  module Pathfinder2
    module Characters
      class TalentsController < Frontend::BaseController
        include Deps[
          add_feat: 'commands.characters_context.pathfinder2.feats.add'
        ]
        include SerializeRelation
        include SerializeResource
        include TranslateHelper

        TALENT_ORIGINS = [0, 1, 2, 3, 11].freeze

        before_action :find_character

        def index
          render json: {
            feats: relation_to_json(relation, ::Pathfinder2::FeatSerializer, cache_options: cache_options, context: feat_context),
            character_feats: character_feats,
            tags: tags
          }, status: :ok
        end

        def create
          result = @character.with_lock { add_feat.call(create_params.merge({ character: @character })) }

          case result
          in { errors: errors, errors_list: errors_list } then unprocessable_response(errors, errors_list)
          else only_head_response
          end
        end

        def destroy
          @character.with_lock do
            character_feat = @character.feats.find(params.expect(:id))
            remove_selection(character_feat)
          end
          only_head_response
        end

        private

        def cache_options
          version = all_selections? ? 'leveling-v2' : 'v0.5.14'
          { key: "feats/#{params[:provider]}/#{I18n.locale}/#{version}", expires_in: 1.day }
        end

        def find_character
          @character = authorized_scope(Character.all).pathfinder2.find(params.expect(:character_id))
        end

        def all_selections? = params[:all_selections] == 'true'

        def feat_context
          all_selections? ? { version: '0.5.19', sanitize_description: true } : {}
        end

        def character_feats
          assigned_feats.flat_map do |character_feat|
            selections = feat_selections(character_feat)
            next [] if selections.empty?

            feat = ::Pathfinder2::FeatSerializer.new(context: feat_context).serialize(character_feat.feat)
            selections = selections.first(1) unless all_selections?
            selections.map { |value| { id: character_feat.id, level: value['level'], type: value['type'], feat: feat } }
          end
        end

        def assigned_feats
          @character.feats.includes(:feat).where(feat_id: @character.data.selected_feats.keys)
            .where(feats: { origin: TALENT_ORIGINS })
        end

        def feat_selections(character_feat)
          selections = @character.data.selected_feats.fetch(character_feat.feat_id, [])
          count = character_feat.selected_count.to_i
          count.positive? ? selections.last(count) : selections
        end

        def remove_selection(character_feat)
          feat_id = character_feat.feat_id
          selected_feats = @character.data.selected_feats

          selections = remaining_selections(character_feat)

          if selections.empty?
            selected_feats.delete(feat_id)
            character_feat.destroy!
          else
            selected_feats[feat_id] = selections
            character_feat.update!(selected_count: selections.size)
          end

          @character.data = @character.data.attributes.merge('selected_feats' => selected_feats)
          @character.save!
        end

        def remaining_selections(character_feat)
          return [] unless params[:selection]

          selection = params.expect(selection: %i[type level])
          selections = feat_selections(character_feat)
          index = selections.index { |value| value['type'] == selection[:type] && value['level'] == selection[:level].to_i }
          raise ActiveRecord::RecordNotFound unless index

          selections.delete_at(index)
          selections
        end

        def tags
          check_cache_value({ key: "feat_tags/#{params[:provider]}/#{I18n.locale}/v0.5.14", expires_in: 1.day }) do
            ::Pathfinder2::Feat.where(origin: TALENT_ORIGINS).pluck(:origin_values).flatten.uniq.index_with do |item|
              catch_missing_i18n(item) { I18n.t("tags.pathfinder.general.#{item}") }
            end
          end
        end

        def relation
          ::Pathfinder2::Feat.where(origin: TALENT_ORIGINS)
        end

        def create_params
          params.require(:feat).permit!.to_h
        end
      end
    end
  end
end
