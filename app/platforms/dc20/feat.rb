# frozen_string_literal: true

module Dc20
  class Feat < Feat
    ANCESTRY_ORIGIN = 'ancestry'
    CLASS_ORIGIN = 'class'
    CLASS_FLAVOR_ORIGIN = 'class_flavor'
    MANEUVER_ORIGIN = 'maneuver'
    TALENT_ORIGIN = 'talent'
    SUBCLASS_ORIGIN = 'subclass'
    SUBCLASS_FLAVOR_ORIGIN = 'subclass_flavor'
    SPELL_ORIGIN = 'spell'
    BASE_ANCESTRY_ORIGIN = 'base_ancestry'
    CLASS_ADDITIONAL_ORIGIN = 'class_additional'
    WILD_FORM_ORIGIN = 'wild_form'
    SUMMON_ORIGIN = 'summon' # DEPRECATED
    CHARACTER_ORIGIN = 'character'

    STATIC = 'static' # рендерится текст
    UPDATE_RESULT = 'update_result' # рендерится, но затемняется
    HIDDEN = 'hidden'
    ONE_FROM_LIST = 'one_from_list' # рендерится список, выбирается одно значение
    MANY_FROM_LIST = 'many_from_list' # рендерится список, выбирается несколько значений
    TEXT = 'text' # может вводиться текст

    SHORT_REST = 'short_rest'
    LONG_REST = 'long_rest'
    COMBAT = 'combat'
    TURN = 'turn'
    ONE_AT_SHORT_REST = 'one_at_short_rest' # 1 заряд восстанавливается при коротком отдыхе

    SELECTABLE_ORIGINS = [0, 3, 4, 7, 10, 11, 12].freeze

    def retired? = info['retired'] == true

    def self.wild_form_traits
      beasts = ::Dc20::Character.ancestries.select { |_, ancestry| ancestry['default'] == false }.keys
      where(origin: ANCESTRY_ORIGIN, origin_value: beasts).or(where(origin: WILD_FORM_ORIGIN))
        .where("COALESCE((info->>'price')::integer, 0) >= 0")
    end

    enum :origin, {
      ANCESTRY_ORIGIN => 0,
      CLASS_ORIGIN => 1,
      CLASS_FLAVOR_ORIGIN => 2,
      MANEUVER_ORIGIN => 3,
      TALENT_ORIGIN => 4,
      SUBCLASS_ORIGIN => 5,
      SUBCLASS_FLAVOR_ORIGIN => 6,
      SPELL_ORIGIN => 7,
      BASE_ANCESTRY_ORIGIN => 8,
      CLASS_ADDITIONAL_ORIGIN => 9,
      WILD_FORM_ORIGIN => 10,
      SUMMON_ORIGIN => 11,
      CHARACTER_ORIGIN => 12
    }
    enum :kind, { STATIC => 0, UPDATE_RESULT => 1, HIDDEN => 2, ONE_FROM_LIST => 3, MANY_FROM_LIST => 4, TEXT => 5 }
    enum :limit_refresh, { SHORT_REST => 0, LONG_REST => 1, COMBAT => 2, ONE_AT_SHORT_REST => 3, TURN => 4 }
  end
end
