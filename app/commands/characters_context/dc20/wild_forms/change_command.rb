# frozen_string_literal: true

module CharactersContext
  module Dc20
    module WildForms
      # Called within UpdateCommand's character lock.
      class ChangeCommand < BaseCommand
        use_contract do
          params do
            required(:character).filled(type?: ::Dc20::Character)
            optional(:wild_form).filled(:string)
            optional(:reduced_cost).filled(:bool)
            optional(:true_form_damage).filled(:integer, gt?: 0)
            optional(:health).hash do
              required(:current).filled(:integer)
              required(:temp).filled(:integer)
            end
          end

          rule(:wild_form, :health, :true_form_damage).validate(:check_at_least_one_present, :check_only_one_present)
        end

        private

        def validate_content(input)
          character = input[:character]
          id = input.fetch(:wild_form, character.data.wild_form)
          form = character.children.dc20_wild_form.find_by(id: id)
          return [I18n.t('not_found')] unless form
          return [I18n.t('validation_error')] unless allowed?(input, form)

          input[:form] = form
          nil
        end

        def allowed?(input, form)
          data = input[:character].data
          return ::Dc20::WildForm.perfected?(data) if input[:true_form_damage]
          return true unless input[:wild_form]

          return false unless conscious?(data) && form_limit(data, form).positive?
          return true if form.data.available || data.wild_form == form.id
          return allow_rebirth?(input) if form.data.rebirth

          can_activate?(input[:character], form, input[:reduced_cost])
        end

        def conscious?(data)
          data.conditions_v2['unconscious'].to_i.zero?
        end

        def allow_rebirth?(input)
          character = input[:character]
          return false unless ::Dc20::WildForm.rebirth?(character.data)

          input[:rebirth] = character.feats.joins(:feat).find_by(feats: { slug: 'master_phoenix' }, used_count: 0)
          input[:rebirth].present?
        end

        def do_persist(input)
          character = input[:character]
          form = input[:form]
          ::Dc20::Character.transaction do
            if input[:true_form_damage]
              damage_true_form(character, input[:true_form_damage])
            elsif input[:health]
              apply_health(character, form, input[:health].stringify_keys)
            else
              input[:rebirth]&.update!(used_count: 1)
              switch_form(character.data, form, input[:reduced_cost])
            end
            form.save!
            character.save!
          end
          { result: character }
        end

        def switch_form(data, form, reduced)
          activate(data, form, reduced && !form.data.rebirth) unless form.data.available || data.wild_form == form.id
          limit_health(form.data, form_limit(data, form))
          data.wild_form = form.id
          data.conditions_v2 = data.conditions_v2.except('bleeding') if data.subclass == 'rampant_growth'
        end

        def valid_discount?(data, form, reduced, limits)
          return !form.data.requires_discount unless reduced

          !data.wild_form_discount_used && (!form.data.requires_discount || limits['extra_traits'].positive?)
        end

        def can_activate?(character, form, reduced)
          limits = character.decorator.wild_form_limits
          data = character.data
          return false unless valid_discount?(data, form, reduced, limits)
          return false if form.data.additional_mana + 1 > limits['mana']

          data.mana_points.fetch('current') >= cost(data, form, reduced)
        end

        def cost(data, form, reduced)
          return 0 if form.data.rebirth

          discount = data.main_class == 'druid' && data.level >= 5 ? 2 : 1
          discount = 0 unless reduced
          [1 + form.data.additional_mana - discount, 0].max
        end

        def activate(data, form, reduced)
          remaining = data.mana_points.fetch('current') - cost(data, form, reduced)
          data.mana_points = { 'current' => remaining }
          data.wild_form_discount_used = true if reduced
          form.data.available = true
          maximum = form.data.health.fetch('max', 3)
          form.data.health = { 'current' => maximum, 'max' => maximum, 'temp' => 0 }
        end

        def limit_health(form_data, maximum)
          current = form_data.health.fetch('current')
          form_data.health = form_data.health.merge('current' => maximum) if current > maximum
        end

        def form_limit(data, form)
          [form.data.health.fetch('max', 3) - data.conditions_v2['doomed'].to_i, 0].max
        end

        def apply_health(character, form, health)
          current = health.fetch('current')
          data = character.data
          retained = current.clamp(0, form_limit(data, form))
          form.data.health = form.data.health.merge(health, 'current' => retained)
          form.data.available = false if retained.zero?
          data.wild_form = nil if retained.zero? || !conscious?(data)
          transfer(character, current - retained)
        end

        def damage_true_form(character, amount)
          data = character.data
          absorbed = [amount, data.health.fetch('temp', 0)].min
          data.health = data.health.merge('temp' => data.health.fetch('temp', 0) - absorbed)
          transfer(character, absorbed - amount)
        end

        def transfer(character, amount)
          return if amount.zero?

          data = character.data
          current = data.health.fetch('current')
          active = data.wild_form
          data.wild_form = nil
          limits = character.decorator.health
          data.wild_form = active
          value = (current + amount).clamp(limits.fetch('death_threshold'), limits.fetch('max'))
          data.health = data.health.merge('current' => value)
          ::Dc20Context::Health.enter_deaths_door(data, current)
        end
      end
    end
  end
end
