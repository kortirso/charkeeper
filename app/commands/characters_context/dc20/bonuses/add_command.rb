# frozen_string_literal: true

module CharactersContext
  module Dc20
    module Bonuses
      class AddCommand < BaseCommand
        ONLY_ADD_TYPE_FIELDS = %i[
          mig agi int cha attribute_saves.mig attribute_saves.agi attribute_saves.int attribute_saves.cha pd_base ad_base
          save_advantages.mig save_advantages.agi save_advantages.int save_advantages.cha save_advantages.death
          health.death_threshold death_save_bonus starting_movement speed_modifier jump attack damage melee_damage
          spell_attack spell_check max_stamina_points max_mana_points stamina_spend_limit mana_spend_limit
          maneuver_points max_health
        ].freeze

        # rubocop: disable-next Metrics/BlockLength
        use_contract do
          params do
            required(:bonusable).filled(type_included_in?: [::Dc20::Character])
            required(:comment).filled(:string)
            optional(:value).hash do
              ONLY_ADD_TYPE_FIELDS.each { |field| optional(field).hash }
              optional(:spells).hash
              optional(:'speeds.ground').hash
              optional(:'speeds.swim').hash
              optional(:'speeds.climb').hash
              optional(:'speeds.flight').hash
              optional(:'speeds.glide').hash
            end
          end

          def variables
            @variables ||=
              {
                combat_mastery: 1,
                level: 1,
                no_armor: true,
                mig: 3,
                agi: 2,
                int: 1,
                cha: 0,
                prime: 3
              }
          end

          def formula = Charkeeper::Container.resolve('formula')

          rule(:value) do
            next if value.blank?

            value.keys.each do |key|
              key(:ability).failure(:invalid_formula) if formula.call(formula: value.dig(key, :value), variables: variables).nil?
            end

            ONLY_ADD_TYPE_FIELDS.each do |key|
              next if value[key].blank?

              key(:ability).failure(:only_add) unless value.dig(key, :type) == 'add'
            end
          end
        end

        private

        def do_persist(input)
          result = ::Character::Bonus.create!(input)

          { result: result }
        end
      end
    end
  end
end
