# frozen_string_literal: true

module SheetsContextV2
  module Pdf
    module Dc20
      class Feats < SheetsContextV2::Pdf::Feats
        include Formatting

        private

        def feature_notes(features)
          form_feats = features.select { |feature| feature[:wild_form] }
          return super if form_feats.empty?

          form = ::Dc20::WildForm.find_by(parent_id: @character.id, id: @character.data.wild_form)
          return super unless form

          super.merge(form.feats.where(id: form_feats.pluck(:id)).pluck(:id, :notes).to_h)
        end

        def row(feature, note)
          result = super
          info = feature[:info]
          tokens = "#{feature[:tokens]} / #{feature[:tokens_max]}" if feature[:tokens_max]
          uses = "×#{feature[:amount]}" if feature[:amount].to_i > 1
          result[:details] = [result[:details], tokens, uses, distance(info['range'])].compact_blank.join(' · ')
          result
        end
      end
    end
  end
end
