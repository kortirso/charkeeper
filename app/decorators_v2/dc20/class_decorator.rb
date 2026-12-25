# frozen_string_literal: true

module Dc20
  class ClassDecorator < ApplicationDecoratorV2
    SPELL_SOURCES = { 'cleric' => 'divine', 'druid' => 'primal', 'wizard' => 'arcane' }.freeze

    def call(result:)
      @result = result
      stats = ClassTable.new(main_class).at(level)
      @result.merge!(resources(stats))
      @result['spell_list'] = Array(SPELL_SOURCES[main_class])
      apply_spell_list if stats.key?(:spells)
      @result
    end

    private

    def resources(stats)
      {
        'max_health' => stats.fetch(:hp) + health_bonus,
        'max_stamina_points' => stats.fetch(:sp, 0) + paths['martial'],
        'maneuver_points' => stats.fetch(:maneuvers, 0) + paths['martial'],
        'max_mana_points' => stats.fetch(:mp, 0),
        'spells' => stats.fetch(:spells, 0)
      }
    end

    def health_bonus
      might = modified_abilities['mig']
      prestige = level > 10 ? level - 9 + might : 0
      might + paths['martial'] + prestige
    end

    def sorcerer_filter
      filter = spell_filter.slice('source')
      tags = []
      if selected_features['innate_power'] == 'awakening_event'
        @result['spells'] += level >= 5 ? 4 : 2
        filter['origin_tags'] = spell_filter.fetch('origin_tags', [])
        tags.concat(filter['origin_tags'])
      end
      tags << 'chaos' if subclass == 'chaos' && level >= 3
      filter['tags'] = tags.uniq if tags.any?
      filter
    end

    def apply_spell_list
      @result['spell_class'] = main_class
      @result['spell_filter'] =
        case main_class
        when 'bard' then spell_filter.slice('schools').merge('tags' => %w[embolden enfeeble healing illusion sound])
        when 'spellblade' then spell_filter.slice('schools').merge('tags' => %w[weapon ward])
        when 'warlock' then spell_filter.slice('schools')
        when 'sorcerer' then sorcerer_filter
        else { 'source' => SPELL_SOURCES.fetch(main_class) }
        end
    end
  end
end
