# frozen_string_literal: true

module CharactersContext
  module Dc20
    module Rest
      class PerformCommand < BaseCommand
        RESTORE_REST_POINTS = %w[half_long complete_long full].freeze
        COMPLETE_RESTS = %w[complete_long full].freeze

        use_contract do
          config.messages.namespace = :dc20_rest

          Rests = Dry::Types['strict.string'].enum('turn', 'combat', 'quick', 'short', 'half_long', 'complete_long', 'full')

          params do
            required(:character).filled(type?: ::Dc20::Character)
            required(:value).filled(Rests)
            optional(:options).hash do
              optional(:spend_rest_points).filled(:integer, gteq?: 0)
              optional(:inactive_periods).filled(:integer, gteq?: 0, lteq?: 2)
              optional(:might_save_failed).filled(:bool)
            end
          end
        end

        private

        def lock_key(input) = "character_update_#{input[:character].id}"
        def lock_time = 0

        def validate_content(input)
          data = input[:character].reload.data
          periods = input.dig(:options, :inactive_periods)
          return unless periods

          maximum = input[:value] == 'complete_long' && data.first_rest_inactive.nil? ? 2 : 1
          [I18n.t('validation_error')] if periods > maximum
        end

        def do_prepare(input)
          character = input[:character]
          rest = input[:value]
          handle_exhaustion(character.data, rest, input.fetch(:options, {})) if RESTORE_REST_POINTS.include?(rest)
          complete_rest(character, rest) if COMPLETE_RESTS.include?(rest)
          character.data.wild_form_discount_used = false if rest == 'combat'
          sheet = character.decorator
          restore_resources(character.data, sheet, rest)
          return if rest.in?(%w[turn combat])

          restore_health(character.data, sheet, rest, input.dig(:options, :spend_rest_points).to_i)
        end

        def handle_exhaustion(data, rest, options)
          periods = options.fetch(:inactive_periods, 0)
          if rest == 'full'
            data.exhaustion_dc = 10
          elsif periods.positive?
            ::Dc20Context::Health.change_condition(data, 'exhaustion', -periods)
          elsif rest == 'complete_long' && !data.first_rest_inactive && options[:might_save_failed]
            ::Dc20Context::Health.change_condition(data, 'exhaustion', 1)
            data.exhaustion_dc += 5
          end
          data.first_rest_inactive = rest == 'half_long' ? periods.positive? : nil
        end

        def complete_rest(character, rest)
          character.data.health = character.data.health.merge('temp' => 0)
          character.data.wild_form = nil
          character.data.wild_form_discount_used = false
          removed = rest == 'full' ? %w[doomed exhaustion] : %w[doomed]
          character.data.conditions_v2 = character.data.conditions_v2.except(*removed)
          restore_wild_forms(character)
        end

        def restore_wild_forms(character)
          character.children.dc20_wild_form.each do |wild_form|
            wild_form.data.available = false
            health = wild_form.data.health
            wild_form.data.health = health.merge('current' => health.fetch('max', 3), 'temp' => 0)
            wild_form.save!
          end
        end

        def restore_health(data, sheet, rest, requested)
          return if data.wild_form

          refresh = RESTORE_REST_POINTS.include?(rest)
          remaining = data.rest_points.fetch('current')
          spent = refresh ? remaining : [requested, remaining].min
          data.health = ::Dc20Context::Health.heal(data, sheet.health, amount: spent)
          data.rest_points = { 'current' => refresh ? sheet.rest_points['max'] : remaining - spent }
        end

        def restore_resources(data, sheet, rest)
          return if rest == 'quick' || data.wild_form

          maximum = sheet.stamina_points.fetch('max')
          regenerated = data.stamina_points.fetch('current') + (maximum / 2.0).ceil
          data.stamina_points = { 'current' => rest == 'turn' ? [regenerated, maximum].min : maximum }
          return unless COMPLETE_RESTS.include?(rest)

          data.mana_points = { 'current' => sheet.mana_points.fetch('max') }
          data.grit_points = { 'current' => sheet.grit_points.fetch('max') }
        end

        def do_persist(input)
          update_refresh(input)

          input[:character].save!

          { result: input[:character] }
        end

        def update_refresh(input)
          return if input[:value] == 'quick'

          feats = input[:character].feats
          expire_features(input[:character], input[:value])
          feats.where(feat: ::Dc20::Feat.where(limit_refresh: limit_refresh(input))).update_all(used_count: 0)
          return if input[:value] != 'short' && input[:value] != 'half_long'

          feats.where(feat: ::Dc20::Feat.where(limit_refresh: :one_at_short_rest))
            .where.not(used_count: 0)
            .find_each { |item| item.decrement!(:used_count) }
        end

        def expire_features(character, rest)
          return if rest == 'turn'

          feats = character.feats
          feats.where(active: true, feat: ::Dc20::Feat.activation_group('stance')).update_all(active: false)
          return if rest == 'combat'

          feats.where(active: true, feat: ::Dc20::Feat.where(slug: 'spell_warder')).update_all(active: false)
          if character.data.selected_features.key?('meditation')
            character.data.selected_features = character.data.selected_features.except('meditation')
            feats.where(feat: ::Dc20::Feat.where(slug: 'meditation')).update_all(value: nil)
          end
        end

        def limit_refresh(input)
          case input[:value]
          when 'turn' then %w[turn]
          when 'combat' then %w[turn combat]
          when 'short', 'half_long' then %w[turn combat short_rest]
          when 'complete_long', 'full' then ::Dc20::Feat.limit_refreshes.keys
          else []
          end
        end
      end
    end
  end
end
