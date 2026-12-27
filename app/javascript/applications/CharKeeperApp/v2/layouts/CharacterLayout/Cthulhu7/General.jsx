import { createMemo } from 'solid-js';

import { CharacterAttributes, CharacterIdentity, CharacterKeyStats, CthulhuSkills } from '../../../components';
import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';
import config from '../../../data/cthulhu7.json';

const TRANSLATION = {
  en: {
    abilities: 'Characteristics',
    standardValuesLeft: 'Standard values left',
    speed: 'Speed'
  },
  ru: {
    abilities: 'Характеристики',
    standardValuesLeft: 'Осталось стандартных значений',
    speed: 'Скорость'
  },
  es: {
    abilities: 'Características',
    standardValuesLeft: 'Valores estándar restantes',
    speed: 'Velocidad'
  }
};

const STANDARD_VALUES = [40, 50, 60, 70, 80];
const STANDARD_VALUE_LIMITS = {
  40: 1,
  50: 3,
  60: 2,
  70: 1,
  80: 1
};

export const Cthulhu7General = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const newCharacter = createMemo(() => props.character.guide_step === 1);

  const items = createMemo(() => Object.entries(config.abilities).map(([slug, values]) => ({
    slug,
    name: localize(values.name, locale())
  })));

  const standardValueCount = (draft, value, ignoredSlug) => Object.entries(draft)
    .filter(([slug, currentValue]) => slug !== ignoredSlug && Number(currentValue) === value)
    .length;

  const standardValuesLeft = (draft) => STANDARD_VALUES
    .map((value) => `${value} × ${Math.max(STANDARD_VALUE_LIMITS[value] - standardValueCount(draft, value), 0)}`)
    .join(' · ');

  return (
    <CharacterIdentity {...props}>
      <CharacterKeyStats items={[{ name: i18n().speed, value: props.character.speed }]} />
      <CharacterAttributes
        character={props.character}
        title={i18n().abilities}
        items={items()}
        values={props.character.abilities || {}}
        displayValues={props.character.abilities || {}}
        field="abilities"
        gridClass="character-stat-grid-eight"
        inputMode
        detailsFor={(slug) => `${Math.trunc(props.character.abilities[slug] / 2)} / ${Math.trunc(props.character.abilities[slug] / 5)}`}
        editorNotice={(draft) => newCharacter() ? `${i18n().standardValuesLeft}: ${standardValuesLeft(draft)}` : null}
        quickValues={newCharacter() ? STANDARD_VALUES : null}
        canSelectQuickValue={(value, slug, draft) => (
          Number(draft[slug]) === value || standardValueCount(draft, value, slug) < STANDARD_VALUE_LIMITS[value]
        )}
        formatValue={(value) => value ?? '—'}
        scenarioFor={(slug) => ({
          provider: 'cthulhu7',
          command: `/check attr ${slug}`,
          title: localize(config.abilities[slug].name, locale()),
          dc: props.character.abilities?.[slug]
        })}
        onOpenRoll={props.onOpenRoll}
        onSaved={props.onReplaceCharacter}
      />
      <CthulhuSkills character={props.character} onOpenRoll={props.onOpenRoll} onSaved={props.onReplaceCharacter} />
    </CharacterIdentity>
  );
};
