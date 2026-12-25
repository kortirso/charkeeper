# frozen_string_literal: true

module Dc20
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

    def heal(data, health, amount:, bleeding: 0, survival_kit: false)
      available = [amount - health.fetch('healing_penalty'), 0].max
      spent = [available, bleeding, data.conditions_v2['bleeding'].to_i].min
      change_condition(data, 'bleeding', -spent)

      current = health.fetch('current')
      restored = current + available - spent
      cap = healing_limit(data, health, survival_kit)
      restored = restored.clamp(current, [current, cap].max) if cap
      health.slice('temp').merge('current' => restored)
    end

    def healing_limit(data, health, survival_kit)
      return [health.fetch('max'), health.fetch('bloodied')].min if survival_kit
      return if data.wild_form # Excess healing transfers to the natural form.

      health.fetch('max')
    end
  end
end
