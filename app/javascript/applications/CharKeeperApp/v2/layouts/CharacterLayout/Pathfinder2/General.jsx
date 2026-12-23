import { createMemo, For } from 'solid-js';

import { CharacterAttributes, CharacterIdentity, CharacterSkills, Conditions, SectionHeading } from '../../../components';
import { useAppLocale } from '../../../context';
import { localize, signed } from '../../../helpers';
import config from '../../../data/pathfinder2.json';

const TRANSLATION = {
  en: {
    abilities: 'Abilities',
    savingThrows: 'Saving throws',
    halfStep: 'One of two boosts above +4',
    level: 'Level'
  },
  ru: {
    abilities: 'Характеристики',
    savingThrows: 'Спасброски',
    halfStep: 'Одно из двух повышений после +4',
    level: 'Уровень'
  },
  es: {
    abilities: 'Características',
    savingThrows: 'Tiradas de salvación',
    halfStep: 'Una de dos mejoras por encima de +4',
    level: 'Nivel'
  }
}

export const Pathfinder2General = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const abilityItems = createMemo(() => Object.entries(config.abilities).map(([slug, values]) => ({
    slug,
    name: localize(values.shortName, locale())
  })));

  const abilities = () => props.character.modified_abilities || {};
  const saves = () => props.character.saving_throws_value || {};

  const openSaveRoll = (slug, name) => props.onOpenRoll({
    provider: 'pathfinder2',
    command: `/check save ${slug}`,
    title: name,
    bonus: saves()[slug]
  });

  return (
    <CharacterIdentity
      {...props}
      description={props.character.names?.race_name}
      additional={props.character.names?.class_name}
    >
      <CharacterAttributes
        character={props.character}
        title={i18n().abilities}
        items={abilityItems()}
        values={props.character.raw_abilities || {}}
        displayValues={abilities()}
        field="abilities"
        primarySlug={props.character.main_ability}
        halfStep={(value) => value % 2 === 1}
        halfStepLabel={i18n().halfStep}
        formatEditValue={(value) => signed(Math.floor((value / 2) - 5))}
        changeValue={(value, direction) => value + (direction > 0 ? (value >= 18 ? 1 : 2) : (value > 18 ? -1 : -2))}
        scenarioFor={(slug) => ({
          provider: 'pathfinder2',
          command: `/check attr ${slug}`,
          title: localize(config.abilities[slug].name, locale()),
          bonus: abilities()[slug]
        })}
        onOpenRoll={props.onOpenRoll}
        onSaved={props.onReplaceCharacter}
      />
      <div class="character-stat-section">
        <SectionHeading title={i18n().savingThrows} variant="stat" />
        <div class="character-stat-grid character-stat-grid-three">
          <For each={Object.entries(config.savingThrows).map(([key, values]) => [key, localize(values.name, locale())])}>
            {([slug, name]) =>
              <button
                type="button"
                class="character-stat character-stat-rollable"
                onClick={() => openSaveRoll(slug, name)}
              >
                <div class="character-stat-title"><span>{name}</span></div>
                <strong>{signed(saves()[slug])}</strong>
              </button>
            }
          </For>
        </div>
      </div>
      <Conditions character={props.character} onReloadCharacter={props.onReloadCharacter} />
      <CharacterSkills character={props.character} config={config} onOpenRoll={props.onOpenRoll} onSaved={props.onReplaceCharacter} />
    </CharacterIdentity>
  );
}
