# frozen_string_literal: true

module Dc20
  class CharacterSerializer < ApplicationSerializer
    include Deps[cache: 'cache.avatars']

    attributes :features, :provider, :id, :name, :level, :main_class, :modified_abilities, :created_at, :avatar, :visions,
               :attribute_points, :classes, :ancestries, :combat_mastery, :save_dc, :precision_defense, :area_defense, :attack,
               :skills, :skill_points, :skill_expertise_points, :guide_step, :trade_points, :trade_expertise_points,
               :language_points, :trades, :trade_knowledge, :language_levels, :attribute_saves, :save_bonuses, :save_points,
               :starting_movement, :tier, :conditions, :attacks, :health, :path_points, :paths, :mana_points, :maneuvers,
               :maneuver_points, :stamina_points, :grit_points, :rest_points, :mana_spend_limit, :stamina_spend_limit,
               :cantrips, :spells, :talent_points, :epic_boon_points, :epic_boons, :attribute_limit, :spell_attack,
               :next_prestige, :remaining_paragon, :remaining_talents,
               :selected_talents, :subclass, :speeds, :jump, :size, :breath, :spell_list, :spell_check, :spell_class,
               :selected_additional_talents, :ancestry_points, :damages, :resistances, :conditions_v2, :abilities, :martial_check,
               :combat_expertise, :spell_filter, :wild_form_available, :wild_form, :wild_forms, :wild_form_limits,
               :untrained_equipment, :equipment_penalty, :focus_properties, :wild_form_discount_used, :ancestry_limit,
               :save_advantages, :first_rest_inactive, :exhaustion_dc, :money,
               :death_save_bonus, :condition_immunities

    delegate :features, :name, :modified_abilities, :health, :combat_mastery, :save_dc, :precision_defense, :breath, :size,
             :area_defense, :attack, :skills, :trades, :attribute_saves, :starting_movement, :tier, :attacks,
             :mana_points, :maneuver_points, :stamina_points, :grit_points, :rest_points, :damages, :mana_spend_limit,
             :stamina_spend_limit, :cantrips, :spells, :speeds, :jump, :visions, :spell_check, :spell_list, :spell_class,
             :martial_check, :spell_attack, :combat_expertise, :spell_filter, :wild_form_available, :wild_form, :wild_forms,
             :wild_form_limits, :untrained_equipment, :equipment_penalty, :focus_properties, :save_points, :save_advantages,
             :death_save_bonus, :condition_immunities, to: :decorator
    delegate :id, :created_at, :data, to: :object
    delegate :remaining_paragon, :remaining_talents, :money, :epic_boons, :attribute_limit, to: :data
    delegate :save_bonuses, :guide_step, :selected_talents, :subclass, :selected_additional_talents,
             :ancestry_points, :abilities, :attribute_points, :classes, :ancestries, :conditions, :conditions_v2,
             :skill_points, :skill_expertise_points,
             :trade_points, :trade_expertise_points, :language_points, :trade_knowledge, :language_levels,
             :paths, :path_points, :maneuvers, :talent_points, :level, :main_class,
             :resistances, :epic_boon_points, :wild_form_discount_used, :first_rest_inactive, :exhaustion_dc, to: :data

    def next_prestige
      return unless level.between?(10, 19) && modified_abilities

      might = modified_abilities.fetch('mig')
      hp = Prestige.health(level + 1, might) - Prestige.health(level, might)
      Prestige.gains(level + 1).merge(health: hp)
    end

    def ancestry_limit
      ::Dc20::AncestrySelection.limit(data)
    end

    def provider
      'dc20'
    end

    def avatar
      cache.fetch_item(id: object.id)
    end

    def decorator
      @decorator ||= {}
      @decorator.fetch(object.id) do |key|
        @decorator[key] = object.decorator(
          simple: (context ? (context[:simple] || false) : false),
          version: (context ? (context[:version] || nil) : nil)
        )
      end
    end
  end
end
