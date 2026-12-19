# frozen_string_literal: true

module Dc20
  class SummonDecorator
    include Deps[formula: 'formula']

    MOVEMENT = %w[burrow_speed climb_speed fly_speed swim_speed].freeze
    ABILITIES = %w[mig agi int cha].freeze

    def call(summon:, summoner:)
      @summon = summon
      @summoner = summoner
      @config = Summon.config
      @traits = Summon.traits(summon.data.kind)
      self
    end

    def max_health
      modifiers = trait_modifiers(@summon.data.ancestry_features.to_h)
      stat_value('max_health', @config['defaults']['max_health'], modifiers, {})
    end

    def instances
      @summon.instances.map do |instance|
        stats = stat_block(instance['ancestry_features'].to_h)
        next instance unless stats

        instance.merge('stats' => stats, 'base_traits' => base_traits(stats))
      end
    end

    private

    def stat_block(counts)
      kind = @summon.data.kind
      attributes = @config['attributes'][kind]
      return unless attributes

      modifiers = trait_modifiers(counts)
      base = @config['defaults'].merge(attributes).except('max_health')
      stats = base.to_h do |key, value|
        [key, stat_value(key, value, modifiers, shared_stats)]
      end
      stats.merge!(shared_stats)
      stats.merge!(movement(kind, modifiers, stats))
      stats['check_bonuses'] = check_bonuses(stats, modifiers)
      stats
    end

    def shared_stats
      @shared_stats ||=
        {
          'prime' => @summoner.modified_abilities.fetch('prime'),
          'save_dc' => @summoner.save_dc,
          'combat_mastery' => @summoner.combat_mastery
        }
    end

    def movement(kind, modifiers, stats)
      base = @config['movement'].fetch(kind, {})
      MOVEMENT.index_with { |key| stat_value(key, base.fetch(key, 0), modifiers, stats) }.reject { |_, value| value.zero? }
    end

    def check_bonuses(stats, modifiers)
      ABILITIES.index_with do |attribute|
        stats.fetch(attribute) + stat_value("#{attribute}_check_bonus", 0, modifiers, shared_stats)
      end.merge('prime' => stats.fetch('prime'))
    end

    def trait_modifiers(counts)
      counts.each_with_object({}) do |(slug, count), result|
        @traits.dig(slug, 'modifiers')&.each do |key, modifier|
          (result[key] ||= []) << [modifier, count.to_i]
        end
      end
    end

    def stat_value(key, base, modifiers, variables)
      modifiers.fetch(key, []).inject(evaluate(base, variables)) do |total, (modifier, count)|
        value = evaluate(modifier['value'], variables)
        modifier['type'] == 'set' ? value : total + (count * value)
      end
    end

    def evaluate(value, variables)
      value.is_a?(Numeric) ? value : formula.call(formula: value, variables: variables).to_i
    end

    def base_traits(stats)
      variables = stats.slice('telepathy_range', 'natural_weapon_damage').symbolize_keys
      entries = @config['base_traits']
      (entries['general'] + entries.fetch(@summon.data.kind, [])).map do |trait|
        trait.merge('description' => trait['description'].transform_values { |text| text % variables })
      end
    end
  end
end
