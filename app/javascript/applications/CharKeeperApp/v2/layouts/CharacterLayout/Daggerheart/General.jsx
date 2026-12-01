import { createMemo, For, Show } from 'solid-js';

import { CharacterAvatar } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize } from '../../../helpers';
import { Star } from '../../../assets';
import config from '../../../data/daggerheart.json';

const TRANSLATION = {
  en: {
    level: 'Level',
    characteristics: 'Traits',
    rollHint: 'Select to roll'
  },
  ru: {
    level: 'Уровень',
    characteristics: 'Характеристики',
    rollHint: 'Нажмите для броска'
  },
  es: {
    level: 'Nivel',
    characteristics: 'Rasgos',
    rollHint: 'Selecciona para tirar'
  }
}

const signed = (value) => value > 0 ? `+${value}` : value ?? '—';

export const DaggerheartGeneral = (props) => {
  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const currentLocale = createMemo(() => {
    const providerLocale = appState.providerLocales['daggerheart'];
    if (providerLocale && providerLocale.includes(`${locale()}-`)) return providerLocale;
    return locale();
  });

  const traits = () => props.character.modified_traits || {};
  const subtitle = () => [props.character.names?.ancestry_name, props.character.names?.community_name, props.character.level && `${i18n().level} ${props.character.level}`].filter(Boolean).join(' · ');

  return (
    <section class="character-general">
      <header class="character-identity">
        <CharacterAvatar avatar={props.avatar} />
        <div><h1>{props.character.name}</h1><p>{subtitle()}</p></div>
      </header>
      <div class="character-stat-section">
        <div class="character-stat-heading"><h2>{i18n().characteristics}</h2><span>{i18n().rollHint}</span></div>
        <div class="character-stat-grid character-stat-grid-six">
          <For each={Object.entries(config.traits).map(([key, values]) => [key, localize(values.shortName, currentLocale())])}>
            {([slug, name]) =>
              <button
                type="button"
                class="character-stat character-stat-rollable"
                onClick={() => props.onOpenRoll({
                  provider: 'daggerheart',
                  command: `/check attr ${slug}`,
                  title: localize(config.traits[slug].name, currentLocale()),
                  bonus: traits()[slug]
                })}
              >
                <div class="character-stat-title">
                  <Show when={props.character.spellcast_traits[0] === slug}>
                    <Star size="16" />
                  </Show>
                  <p>{name}</p>
                </div>
                <strong>{signed(traits()[slug])}</strong>
              </button>
            }
          </For>
        </div>
      </div>
    </section>
  );
}
