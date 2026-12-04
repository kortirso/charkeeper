import { createMemo, For } from 'solid-js';

import { CharacterAttributes, CharacterAvatar, CharacterSkills } from '../../../components';
import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';
import config from '../../../data/pathfinder2.json';

const TRANSLATION = {
  en: {
    health: 'Health',
    armorClass: 'AC',
    abilities: 'Abilities',
    savingThrows: 'Saving throws',
    halfStep: 'One of two boosts above +4',
    level: 'Level'
  },
  ru: {
    health: 'Здоровье',
    armorClass: 'КБ',
    abilities: 'Характеристики',
    savingThrows: 'Спасброски',
    halfStep: 'Одно из двух повышений после +4',
    level: 'Уровень'
  },
  es: {
    health: 'Salud',
    armorClass: 'CA',
    abilities: 'Características',
    savingThrows: 'Tiradas de salvación',
    halfStep: 'Una de dos mejoras por encima de +4',
    level: 'Nivel'
  }
}

const signed = (value) => value > 0 ? `+${value}` : value ?? '—';

export const Pathfinder2General = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const abilityItems = createMemo(() => Object.entries(config.abilities).map(([slug, values]) => ({
    slug,
    name: localize(values.shortName, locale())
  })));

  const abilities = () => props.character.modified_abilities || {};
  const saves = () => props.character.saving_throws_value || {};
  const subtitle = () => [props.character.names?.race_name, props.character.names?.class_name, props.character.level && `${i18n().level} ${props.character.level}`].filter(Boolean).join(' · ');

  return (
    <section class="character-general">
      <header class="character-identity">
        <CharacterAvatar avatar={props.avatar} />
        <div><h1>{props.character.name}</h1><p>{subtitle()}</p></div>
      </header>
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
        <h2>{i18n().savingThrows}</h2>
        <div class="character-stat-grid character-stat-grid-three">
          <For each={Object.entries(config.savingThrows).map(([key, values]) => [key, localize(values.name, locale())])}>
            {([slug, name]) =>
              <button
                type="button"
                class="character-stat character-stat-rollable"
                onClick={() => props.onOpenRoll({
                  provider: 'pathfinder2',
                  command: `/check save ${slug}`,
                  title: name,
                  bonus: saves()[slug]
                })}
              >
                <div class="character-stat-title"><span>{name}</span></div>
                <strong>{signed(saves()[slug])}</strong>
              </button>
            }
          </For>
        </div>
      </div>
      <CharacterSkills character={props.character} config={config} onOpenRoll={props.onOpenRoll} onSaved={props.onReplaceCharacter} />
    </section>
  );
}
