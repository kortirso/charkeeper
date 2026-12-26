# frozen_string_literal: true

module Dc20
  class Feat < Feat
    ANCESTRY_ORIGIN = 'ancestry'
    CLASS_ORIGIN = 'class'
    CLASS_FLAVOR_ORIGIN = 'class_flavor'
    MANEUVER_ORIGIN = 'maneuver'
    TALENT_ORIGIN = 'talent'
    EPIC_BOON_ORIGIN = 'epic_boon'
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

    SELECTABLE_ORIGINS = [0, 3, 4, 7, 10, 11, 12, 13].freeze

    TALENT_EXPANSIONS = {
      'spell_school_initiate' => 'expanded_spell_school',
      'innate_power' => 'sorcerous_origin_expansion',
      'pact_boon' => 'expanded_boon'
    }.freeze

    scope :epic_boons, -> { where(origin: EPIC_BOON_ORIGIN, user_id: nil) }
    scope :maneuvers, -> { where(origin: MANEUVER_ORIGIN, user_id: nil) }

    # Divine Domain has its own origin in both production catalogs.
    def self.class_features
      where(origin: CLASS_ORIGIN).or(where(origin: CLASS_ADDITIONAL_ORIGIN, slug: 'divine_domain'))
    end

    def class_feature?
      return false if conditions['choice'] || conditions['main_class']

      origin == CLASS_ORIGIN || (origin == CLASS_ADDITIONAL_ORIGIN && slug == 'divine_domain')
    end

    def available_boon?(data)
      return false if retired? || data.epic_boon_points <= 0 || data.level < conditions['level'].to_i
      return false if data.epic_boons.size >= Dc20Context::Prestige.boon_limit(data.level)

      info['multiple'] || data.epic_boons.none? { |entry| entry['slug'] == slug }
    end

    def retired? = info['retired'] == true

    def self.activation_group(group)
      where("info->>'activation_group' = ?", group)
    end

    def activation_available?(character, link_id)
      limit = activation_limit(character.data)
      return true unless limit

      group = self.class.activation_group(info['activation_group'])
      character.feats.where(active: true, feat: group).where.not(id: link_id).count < limit
    end

    def activation_limit(data)
      case info['activation_group']
      when 'stance' then data.main_class == 'monk' && data.level >= 9 ? 2 : 1
      when 'rune' then data.level >= 7 ? 2 : 1
      end
    end

    def choice_level(data)
      if class_feature? && origin_value != data.main_class
        return data.talent_choices.filter_map { |pick| pick['feature_level'] if pick['owner'] == origin_value }.max || 1
      end

      data.level
    end

    def choice_limit(level, ranks: 1, bonus: 0)
      return ranks if info['choice_per_rank']

      limit = info.fetch('choice_limits', {}).select { |minimum, _| level >= minimum.to_i }.values.max
      limit + bonus if limit
    end

    def options_at(level, fire: false, sheet: nil)
      return weapon_options(fire) if info['weapon_choice']
      return spell_options if info['spell_choice']
      return base_options(sheet) if sheet && TALENT_EXPANSIONS.key?(slug)
      return options unless info['option_levels']

      options.reject { |key, _| info['option_levels'][key].to_i > level }
    end

    def base_options(sheet)
      options&.except(*sheet.talent_picks(TALENT_EXPANSIONS.fetch(slug)))
    end
    private :base_options

    def weapon_options(fire)
      config = ::Dc20::Character.config
      types = %w[bludge pierce slash poison]
      types << 'fire' if fire
      styles = config.fetch('weaponStyles').except('Bow', 'Crossbow', 'Sling')
      styles.keys.product(types).to_h do |style, type|
        name = styles.dig(style, 'name')
        damage = config.dig('damages', type, 'name')
        labels = %w[en ru].index_with { |lang| "#{name[lang]} · #{damage[lang]}" }
        ["#{style.downcase}_#{type}", labels]
      end
    end
    private :weapon_options

    def spell_options
      tags = I18n.t('tags.dc20.spell_tags').transform_keys { |key| "tag_#{key}" }
      schools = ::Dc20::Character.config.fetch('schools').to_h do |key, school|
        ["school_#{key}", school['name'].fetch(I18n.locale.to_s, school['name']['en'])]
      end
      schools.merge(tags).transform_values { |label| { I18n.locale.to_s => label } }
    end
    private :spell_options

    def self.wild_form_traits
      beasts = ::Dc20::Character.ancestries.select { |_, ancestry| ancestry['default'] == false }.keys
      where(origin: ANCESTRY_ORIGIN, origin_value: beasts).or(where(origin: WILD_FORM_ORIGIN))
        .where("info->>'retired' IS DISTINCT FROM 'true'")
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
      CHARACTER_ORIGIN => 12,
      EPIC_BOON_ORIGIN => 13
    }
    enum :kind, { STATIC => 0, UPDATE_RESULT => 1, HIDDEN => 2, ONE_FROM_LIST => 3, MANY_FROM_LIST => 4, TEXT => 5 }
    enum :limit_refresh, { SHORT_REST => 0, LONG_REST => 1, COMBAT => 2, ONE_AT_SHORT_REST => 3, TURN => 4 }
  end
end
