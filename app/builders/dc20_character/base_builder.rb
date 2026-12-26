# frozen_string_literal: true

module Dc20Character
  class BaseBuilder
    def call(result:)
      bonuses = ::Dc20Context::AncestrySelection.bonuses(result[:ancestry_features])
      result.merge({
        classes: {},
        ancestries: result[:ancestry_feats].keys,
        attribute_points: 12 + bonuses[:attribute_points],
        skill_points: 4 + bonuses[:skill_points],
        trade_points: 3 + bonuses[:trade_points],
        language_levels: { 'common' => 2 },
        skill_expertise_points: 0,
        trade_expertise_points: 0,
        guide_step: result[:skip_guide] ? nil : 1,
        maneuvers: []
      }).except(:skip_guide)
    end
  end
end
