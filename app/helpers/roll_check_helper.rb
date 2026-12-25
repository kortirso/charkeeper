# frozen_string_literal: true

module RollCheckHelper
  include TranslateHelper

  def dc20_check_label(type, target)
    key = 'services.bot_context.representers.check.dc20'
    return I18n.t("#{key}.death") if type == 'save' && target == 'death'
    return I18n.t("#{key}.#{target}") if type == 'attack' && %w[self spell spell_check martial].include?(target)

    I18n.t("#{key}.#{type}", name: dc20_target_name(type, target))
  end

  def daggerheart_roll_result_message(result)
    case result[:status]
    when :crit_success then I18n.t('services.bot_context.representers.check.daggerheart.crit_success')
    when :with_hope then I18n.t('services.bot_context.representers.check.daggerheart.with_hope', result: result[:total])
    when :with_fear then I18n.t('services.bot_context.representers.check.daggerheart.with_fear', result: result[:total])
    end
  end

  def dnd_roll_result_message(result)
    case result[:status]
    when :crit_success then I18n.t('services.bot_context.representers.check.dnd.crit_success')
    when :crit_failure then I18n.t('services.bot_context.representers.check.dnd.crit_failure')
    else I18n.t('services.bot_context.representers.check.dnd.success', result: result[:total])
    end
  end

  private

  def dc20_target_name(type, target)
    case type
    when 'attr', 'save' then translate(Dc20::Character.abilities.dig(target, 'name')) || target.capitalize
    when 'skill' then translate(Dc20::Character.skills.dig(target, 'name')) || target
    when 'trade' then translate(Config.data('dc20', 'trades').dig(target, 'name')) || target
    else target
    end
  end
end
