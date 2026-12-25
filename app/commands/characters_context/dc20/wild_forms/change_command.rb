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
            optional(:health).hash do
              required(:current).filled(:integer)
              required(:temp).filled(:integer)
            end
          end

          rule(:wild_form, :health).validate(:check_at_least_one_present, :check_only_one_present)
        end

        private

        def validate_content(input)
          character = input[:character]
          id = input.fetch(:wild_form, character.data.wild_form)
          form = character.children.dc20_wild_form.find_by(id: id)
          return [I18n.t('not_found')] unless form
          return [I18n.t('validation_error')] if input[:wild_form] && !can_activate?(character, form, input[:reduced_cost])

          input[:form] = form
          nil
        end

        def do_persist(input)
          character = input[:character]
          form = input[:form]
          ::Dc20::Character.transaction do
            if input[:health]
              apply_health(character, form, input[:health].stringify_keys)
            else
              activate(character, form, input[:reduced_cost]) unless form.data.available || character.data.wild_form == form.id
              character.data.wild_form = form.id
            end
            form.save!
            character.save!
          end
          { result: character }
        end

        def can_activate?(character, form, reduced)
          data = character.data
          return true if form.data.available || data.wild_form == form.id
          return false if reduced && data.wild_form_discount_used
          return false if form.data.additional_mana + 1 > (data.level / 2.0).ceil

          data.mana_points.fetch('current') >= cost(data, form, reduced)
        end

        def cost(data, form, reduced)
          discount = data.main_class == 'druid' && data.level >= 5 ? 2 : 1
          discount = 0 unless reduced
          [1 + form.data.additional_mana - discount, 0].max
        end

        def activate(character, form, reduced)
          data = character.data
          remaining = data.mana_points.fetch('current') - cost(data, form, reduced)
          data.mana_points = { 'current' => remaining }
          data.wild_form_discount_used = true if reduced
          form.data.available = true
          maximum = form.data.health.fetch('max', 3)
          form.data.health = { 'current' => maximum, 'max' => maximum, 'temp' => 0 }
        end

        def apply_health(character, form, health)
          maximum = form.data.health.fetch('max', 3)
          current = health.fetch('current')
          form.data.health = health.merge('max' => maximum, 'current' => current.clamp(0, maximum))
          if current <= 0
            form.data.available = false
            character.data.wild_form = nil
          end
          transfer(character, current - current.clamp(0, maximum))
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
        end
      end
    end
  end
end
