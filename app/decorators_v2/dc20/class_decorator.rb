# frozen_string_literal: true

module Dc20
  class ClassDecorator < ApplicationDecoratorV2
    include TalentCalculations

    SPELL_SOURCES = { 'cleric' => 'divine', 'druid' => 'primal', 'wizard' => 'arcane' }.freeze

    def call(result:)
      @result = result
      stats = Dc20Context::ClassTable.new(main_class).at(level)
      @result.merge!(resources(stats))
      @result['spell_class'] = main_class if stats.key?(:spells)
      @result['spell_list'] = Array(SPELL_SOURCES[spell_class])
      apply_spell_list if spell_class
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
      might + paths['martial'] + Dc20Context::Prestige.health(level, might)
    end

    def sorcerer_filter
      filter = spell_filter.slice('source')
      tags = []
      if sorcerous_origins.include?('awakening_event')
        @result['spells'] += improved_origin?('awakening_event') ? 4 : 2
        filter['origin_tags'] = spell_filter.fetch('origin_tags', [])
        tags.concat(filter['origin_tags'])
      end
      tags << 'chaos' if subclass == 'chaos' && level >= 3
      filter['tags'] = tags.uniq if tags.any?
      filter
    end

    def cleric_filter
      filter = { 'source' => 'divine', 'schools' => [], 'tags' => [] }
      Array(selected_features['divine_domain']).each do |domain|
        if domain == 'divine_damage_expansion_domain'
          filter['tags'] << selected_features['divine_damage'] if selected_features['divine_damage']
        elsif %w[magic_domain magic_domain_2 magic_domain_3].include?(domain)
          add_spell_choice(domain, filter['schools'], filter['tags'])
        end
      end
      filter
    end

    def add_spell_choice(key, schools, tags)
      kind, name = selected_features[key].to_s.split('_', 2)
      return unless name

      schools << name if kind == 'school'
      tags << name if kind == 'tag'
    end

    def spellblade_filter
      schools = subclass == 'paladin' && level >= 3 ? ['invocation'] : []
      tags = %w[weapon ward]
      add_spell_choice('magus', schools, tags) if Array(selected_features['spellblade_disciplines']).include?('magus')
      spell_filter.slice('schools').merge('tags' => tags.uniq, 'bonus_schools' => schools.uniq)
    end

    def wizard_filter
      tag = { 'portal_mage' => 'teleportation', 'witch' => 'curse' }[subclass] if level >= 3
      { 'source' => 'arcane', 'signature_school' => selected_features['spell_school_initiate'], 'tags' => Array(tag) }.compact
    end

    def apply_spell_list
      @result['spell_filter'] =
        case spell_class
        when 'cleric' then cleric_filter
        when 'bard' then { 'schools' => %w[enchantment], 'tags' => %w[embolden enfeeble healing illusion sound] }
        when 'spellblade' then spellblade_filter
        when 'wizard' then wizard_filter
        when 'warlock' then spell_filter.slice('schools')
        when 'sorcerer' then sorcerer_filter
        else { 'source' => SPELL_SOURCES[spell_class] }
        end
    end
  end
end
