# frozen_string_literal: true

module CharactersContext
  module Dc20
    module Feats
      class AddCommand < BaseCommand
        use_contract do
          params do
            required(:character).filled(type_included_in?: [::Dc20::Character, ::Dc20::WildForm, ::Dc20::Summon])
            required(:feat).filled(type?: ::Dc20::Feat)
            optional(:with_subfeats).filled(:bool)
            optional(:prepared_by).maybe(:string)
          end
        end

        private

        def do_persist(input) # rubocop: disable Metrics/AbcSize, Metrics/CyclomaticComplexity, Metrics/MethodLength, Metrics/PerceivedComplexity
          return { result: :ok } if ::Character::Feat.exists?(input.slice(:character, :feat))

          ActiveRecord::Base.transaction do
            ::Character::Feat.create!(
              input.except(:with_subfeats).merge(
                ready_to_use: true,
                used_count: 0,
                limit_refresh: ::Dc20::Feat.limit_refreshes[input[:feat].limit_refresh],
                tokens: input[:feat].tokens.nil? ? nil : 0
              )
            )

            input[:feat].info['rewrite']&.each { |key, value| input[:character].data[key] = value }
            input[:feat].info['increase']&.each { |key, value| input[:character].data[key] += value }
            input[:feat].info['merge']&.each do |key, values|
              attribute = input[:character].data[key]
              values.each do |value_key, value|
                attribute = attribute.merge({ attribute[value_key] => attribute[value_key] + value })
              end
            end

            # если добавляется классовый навык - то увеличить счетчик классовых навыков
            if input[:feat].class_feature? && input[:feat].origin_value
              input[:character].data.classes ||= {}
              input[:character].data['classes'][input[:feat].origin_value] ||= 0
              input[:character].data['classes'][input[:feat].origin_value] += 1
            end

            input[:character].save!
          end

          add_multiclass_flavor(input[:character], input[:feat]) if input[:feat].class_feature?
          add_subfeats(input[:character], input[:feat]) if input[:with_subfeats]

          { result: :ok }
        end

        def add_subfeats(character, feat)
          source = feat.slug if feat.conditions['choice']
          feat.info['feats']&.each do |slug|
            subfeat = ::Dc20::Feat.find_by(slug: slug, user_id: feat.user_id)
            call(character: character, feat: subfeat, prepared_by: source) if subfeat
          end
        end

        def add_multiclass_flavor(character, feat)
          return if character.data.main_class == feat.origin_value || character.data.classes&.dig(feat.origin_value) != 2

          flavor = ::Dc20::Feat.find_by(origin: 'class_flavor', origin_value: feat.origin_value)
          call(character: character, feat: flavor) if flavor
        end
      end
    end
  end
end
