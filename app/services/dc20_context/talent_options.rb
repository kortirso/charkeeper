# frozen_string_literal: true

module Dc20Context
  # Определяет доступные варианты таланта, проверяет их сочетания и рассчитывает бонусы к выбору черт.
  class TalentOptions
    def initialize(sheet, talent)
      @sheet = sheet
      @talent = talent
    end

    def available
      return {} unless @talent.info['selection']

      @talent.options.select { |key, _| allowed?(key) }
    end

    def valid?(picks)
      return picks.empty? unless @talent.info['selection']
      return false unless (picks - available.keys).empty?

      case @talent.info['selection']
      when 'single' then picks.one?
      when 'pair' then picks.size == 2 && valid_pair?(picks)
      when 'scholar' then valid_scholar?(picks)
      end
    end

    def self.bonuses(talent, picks)
      talent.info.fetch('choice_bonus', {}).transform_values { |value| picks.include?('two') ? 2 : value }
    end

    private

    def allowed?(key)
      case @talent.slug
      when 'school_savant' then @sheet.signature_schools.include?(key)
      when 'expanded_spell_school' then @sheet.signature_schools.exclude?(key)
      when 'pact_curse' then @sheet.pact_boons.include?(key)
      when 'expanded_boon' then available_boon?(key)
      when 'sorcerous_origin_expansion' then available_origin?(key)
      else true
      end
    end

    def available_boon?(key)
      return @sheet.pact_boons.exclude?(key) unless key.include?('+') || key.start_with?('improve_')

      @sheet.level >= 6 && (key.delete_prefix('improve_').split('+') - @sheet.pact_boons).empty?
    end

    def available_origin?(key)
      return @sheet.talent_picks(@talent.slug).exclude?('mana') if key == 'mana'
      return @sheet.sorcerous_origins.exclude?(key) unless key.start_with?('improve_')

      @sheet.level >= 6 && !@sheet.improved_origin?(key.delete_prefix('improve_'))
    end

    def valid_pair?(picks)
      return true if @talent.slug == 'origin_increase'
      return false unless picks.uniq == picks

      picks.grep(/\Aimprove_/).all? { |key| (@sheet.sorcerous_origins + picks).include?(key.delete_prefix('improve_')) }
    end

    def valid_scholar?(picks)
      return false unless picks.uniq == picks && picks.size.between?(1, 3)

      picks.one? || (picks - Dc20::Character.config.fetch('schools').keys).empty?
    end
  end
end
