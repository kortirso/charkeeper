import { createMemo } from 'solid-js';

import { CharacterAttributes, CharacterIdentity, Conditions, Dc20Skills } from '../../../components';
import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';
import config from '../../../data/dc20.json';

const TRANSLATION = {
  en: {
    abilities: 'Attributes',
    attributePoints: 'Attribute points left',
    prime: 'Prime',
    save: 'Save',
    savePoints: 'Save points left',
    releasePoints: 'Free up save points before lowering Charisma.'
  },
  ru: {
    abilities: 'Характеристики',
    attributePoints: 'Осталось очков характеристик',
    prime: 'Основная',
    save: 'Спас',
    savePoints: 'Осталось очков спасов',
    releasePoints: 'Перед снижением харизмы освободите очки спасов.'
  },
  es: {
    abilities: 'Características',
    attributePoints: 'Puntos de atributo restantes',
    prime: 'Principal',
    save: 'Salvación',
    savePoints: 'Puntos de salvación disponibles',
    releasePoints: 'Libera puntos de salvación antes de reducir el carisma.'
  }
};

export const Dc20General = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const description = createMemo(() => props.character.ancestries
    ?.map((ancestry) => config.ancestries[ancestry]?.name)
    .filter(Boolean)
    .map((name) => localize(name, locale()))
    .join(' · '));

  const additional = createMemo(() => {
    const name = config.classes[props.character.main_class]?.name;
    return name ? localize(name, locale()) : undefined;
  });

  const items = createMemo(() => Object.entries(config.abilities).map(([slug, values]) => ({
    slug,
    name: localize(values.name, locale())
  })));

  const checkBonus = (slug) => props.character.modified_abilities[slug] - (props.character.conditions_v2?.exhaustion || 0);
  const assigned = (values) => Object.values(values).reduce((sum, value) => sum + value, 0);
  const remaining = (draft) => props.character.save_points + assigned(props.character.save_bonuses) - assigned(draft);
  const canLowerCharisma = (value) => value > props.character.abilities.cha - props.character.save_points;

  const pointsLeft = (draft) => {
    const initial = Object.values(props.character.abilities || {}).reduce((sum, value) => sum + value, 0);
    const current = Object.values(draft).reduce((sum, value) => sum + value, 0);
    const notice = `${i18n().attributePoints}: ${props.character.attribute_points - (current - initial)}`;
    if (draft.cha > -2 && !canLowerCharisma(draft.cha)) return `${notice} · ${i18n().releasePoints}`;

    return notice;
  };

  return (
    <CharacterIdentity {...props} description={description()} additional={additional()}>
      <CharacterAttributes
        character={props.character}
        title={i18n().abilities}
        items={items()}
        values={props.character.abilities || {}}
        displayValues={props.character.modified_abilities || {}}
        field="abilities"
        gridClass="character-stat-grid-four"
        editorNotice={pointsLeft}
        canDecrease={(value, slug) => value > -2 && (slug !== 'cha' || canLowerCharisma(value))}
        canIncrease={(value) => value < Math.floor(props.character.level / 5) + 3}
        scenarioFor={(slug) => ({
          provider: 'dc20',
          command: `/check attr ${slug}`,
          title: localize(config.abilities[slug].name, locale()),
          bonus: checkBonus(slug),
          maxAdvantage: 10
        })}
        derivedItems={[
          {
            name: i18n().prime,
            value: props.character.modified_abilities?.prime,
            scenario: {
              provider: 'dc20',
              command: '/check attr prime',
              title: i18n().prime,
              bonus: checkBonus('prime'),
              maxAdvantage: 10
            }
          }
        ]}
        onOpenRoll={props.onOpenRoll}
        onSaved={props.onReplaceCharacter}
      />
      <CharacterAttributes
        character={props.character}
        title={i18n().save}
        items={items()}
        values={props.character.save_bonuses}
        displayValues={props.character.attribute_saves}
        field="save_bonuses"
        gridClass="character-stat-grid-four"
        hint={`${i18n().savePoints}: ${props.character.save_points}`}
        editorNotice={(draft) => `${i18n().savePoints}: ${remaining(draft)}`}
        canDecrease={(value) => value > 0}
        canIncrease={(value, _, draft) => value < 3 && remaining(draft) > 0}
        scenarioFor={(slug) => ({
          provider: 'dc20',
          command: `/check save ${slug}`,
          title: `${i18n().save}: ${localize(config.abilities[slug].name, locale())}`,
          bonus: props.character.attribute_saves?.[slug],
          initialAdvantage: props.character.save_advantages?.[slug],
          maxAdvantage: 10
        })}
        onOpenRoll={props.onOpenRoll}
        onSaved={props.onReplaceCharacter}
      />
      <Conditions character={props.character} onReloadCharacter={props.onReloadCharacter} />
      <Dc20Skills character={props.character} config={config} onOpenRoll={props.onOpenRoll} onSaved={props.onReplaceCharacter} />
    </CharacterIdentity>
  );
};
