# frozen_string_literal: true

module Dc20Character
  class BaseBuilder
    def call(result:)
      result.merge({
        classes: {},
        ancestries: result[:ancestry_feats].keys,
        attribute_points: 12 + result[:ancestry_features].fetch('attribute_increase', 0),
        skill_points: 4 + (2 * result[:ancestry_features].fetch('skill_increase', 0)),
        language_levels: { 'common' => 2 },
        skill_expertise_points: 0,
        trade_expertise_points: 0,
        guide_step: result[:skip_guide] ? nil : 1,
        maneuvers: []
      }).except(:skip_guide)
    end
  end
end
