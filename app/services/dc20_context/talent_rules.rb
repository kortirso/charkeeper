# frozen_string_literal: true

module Dc20Context
  # Проверяет доступность и стоимость талантов, а также условия выбора черт других классов и подклассов.
  class TalentRules
    def initialize(character)
      @character = character
      @sheet = character.decorator(simple: true)
    end

    def available
      Dc20::Feat.where(origin: 'talent', user_id: nil).select do |talent|
        selected?(talent) || eligible?(talent)
      end
    end

    def options_for(talent)
      TalentOptions.new(@sheet, talent)
    end

    def choices_for(talent)
      @sheet.talent_choices.select { |choice| choice['talent_id'] == talent.id }
    end

    def feature_title(id)
      known.find { |feature| feature.id == id }&.title
    end

    def selected?(talent)
      @sheet.selected_talents.key?(talent.id)
    end

    def eligible?(talent)
      return false if talent.origin != 'talent' || talent.retired? || talent.user_id
      return false if @sheet.level < talent.conditions['level'].to_i
      return false unless requirements_met?(talent)

      repeatable?(talent) && options_available?(talent)
    end

    def paragon?(talent)
      @sheet.remaining_paragon.positive? && ['general', @sheet.main_class].include?(talent.origin_value)
    end

    def valid?(input)
      talent = input[:talent]
      return false unless eligible?(talent) && valid_cost?(input)
      return false unless valid_feature?(talent, input[:feat])

      options_for(talent).valid?(input.fetch(:picks, []))
    end

    def multiclass_features
      @multiclass_features ||= Dc20::Feat.class_features.or(Dc20::Feat.where(origin: 'subclass'))
        .where(user_id: nil).where.not(id: known.map(&:id)).select do |feat|
          !feat.retired? && multiclass_allowed?(feat)
        end
    end

    private

    def known
      @known ||= Dc20::Feat.where(id: @character.feats.select(:feat_id)).reject(&:retired?)
    end

    def class_levels
      @class_levels ||= levels(known.select(&:class_feature?))
    end

    def subclass_levels
      @subclass_levels ||= levels(known.select { |feat| feat.origin == 'subclass' })
    end

    def levels(feats)
      feats.group_by(&:origin_value).transform_values { |group| group.map { |feat| feat.conditions['level'].to_i } }
    end

    def requirements_met?(talent)
      return false unless (Array(talent.info['required_features']) - known.map(&:slug)).empty?

      general?(talent) || class_levels.key?(talent.origin_value)
    end

    def general?(talent)
      %w[general multiclass].include?(talent.origin_value)
    end

    def repeatable?(talent)
      return true unless selected?(talent)
      return false unless talent.info['multiple'] && @sheet.level >= talent.info['repeat_level'].to_i

      !talent.info['max'] || @sheet.selected_talents[talent.id] < talent.info['max']
    end

    def options_available?(talent)
      return true unless talent.info['selection']

      minimum = talent.info['selection'] == 'pair' && talent.slug != 'origin_increase' ? 2 : 1
      options_for(talent).available.size >= minimum
    end

    def valid_cost?(input)
      return !input[:additional] && paragon?(input[:talent]) if input[:paragon]

      input[:additional] || @sheet.remaining_talents.positive?
    end

    def valid_feature?(talent, feat)
      return feat.nil? unless talent.origin_value == 'multiclass'

      feat && multiclass_features.include?(feat)
    end

    def multiclass_allowed?(feat)
      level = feat.conditions['level'].to_i
      if feat.class_feature?
        class_allowed?(feat.origin_value, level)
      elsif feat.origin == 'subclass' && !feat.conditions['choice']
        subclass_allowed?(feat.origin_value, level)
      end
    end

    def class_allowed?(owner, level)
      return false unless Dc20::Character.classes_info.key?(owner)

      case level
      when 1 then true
      when 5 then @sheet.level >= 6 && class_levels[owner]&.include?(1)
      when 9 then @sheet.level >= 11 && class_levels[owner]&.include?(5)
      end
    end

    def subclass_parent(owner)
      Dc20::Character.classes_info.find { |_, info| info['subclasses'].key?(owner) }&.first
    end

    def subclass_allowed?(owner, level)
      parent = subclass_parent(owner)
      return false unless parent

      return @sheet.level >= 6 && class_levels.fetch(parent, []).include?(1) if level == 3

      previous = { 7 => 3, 10 => 7 }[level]
      previous && @sheet.level > level && subclass_levels.fetch(owner, []).include?(previous)
    end
  end
end
