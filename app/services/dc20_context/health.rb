# frozen_string_literal: true

module Dc20Context
  # Учитывает урон, лечение и кровотечение, добавляет истощение при падении здоровья до нуля или ниже.
  module Health
    module_function

    def change_condition(data, slug, delta)
      return if delta.zero?

      stacks = data.conditions_v2[slug].to_i + delta
      data.conditions_v2 = stacks.positive? ? data.conditions_v2.merge(slug => stacks) : data.conditions_v2.except(slug)
    end

    def enter_deaths_door(data, previous)
      change_condition(data, 'exhaustion', 1) if previous.positive? && data.health.fetch('current') <= 0
    end

    def lose(health, amount)
      health.slice('temp').merge('current' => health.fetch('current') - amount)
    end

    def heal(data, health, amount:, bleeding: 0)
      available = [amount - health.fetch('healing_penalty'), 0].max
      spent = [available, bleeding, data.conditions_v2['bleeding'].to_i].min
      change_condition(data, 'bleeding', -spent)

      current = health.fetch('current')
      restored = current + available - spent
      # Excess healing in a wild form transfers to the natural form.
      restored = restored.clamp(current, [current, health.fetch('max')].max) unless data.wild_form
      health.slice('temp').merge('current' => restored)
    end
  end
end
