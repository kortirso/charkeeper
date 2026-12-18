import { For, Show } from 'solid-js';

import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';

const TRANSLATION = {
  en: {
    range: 'Range',
    spaces: 'sp.',
    self: 'Self',
    enhancements: 'Enhancements',
    repeatable: 'Repeatable',
    ap: 'AP',
    mp: 'MP',
    sp: 'SP'
  },
  ru: {
    range: 'Дальность',
    spaces: 'кл.',
    self: 'На себя',
    enhancements: 'Улучшения',
    repeatable: 'Многократное',
    ap: 'ОД',
    mp: 'ОМ',
    sp: 'ОВ'
  },
  es: {
    range: 'Alcance',
    spaces: 'esp.',
    self: 'Personal',
    enhancements: 'Mejoras',
    repeatable: 'Repetible',
    ap: 'PA',
    mp: 'PM',
    sp: 'PE'
  }
};

const localizedText = (value, locale) => value && typeof value === 'object' ? localize(value, locale) : value;

export const dc20PriceText = (price, locale) => {
  const labels = localize(TRANSLATION, locale);
  return Object.entries(price || {}).map(([slug, value]) => `${value ?? 'X'} ${labels[slug] || slug}`).join(', ');
};

export const Dc20Range = (props) => {
  const [locale] = useAppLocale();

  const i18n = () => localize(TRANSLATION, locale());
  const range = () => {
    const value = String(localizedText(props.value, locale()) ?? '').trim();
    if (/^(self|0)$/i.test(value)) return i18n().self;

    const spaces = value.match(/^(\d+(?:\.\d+)?)(?:\s+spaces?)?$/i);
    return spaces ? `${spaces[1]} ${i18n().spaces}` : value;
  };

  return (
    <Show when={range()}>
      {(value) => <span class="dc20-detail">{i18n().range} · {value()}</span>}
    </Show>
  );
};

export const Dc20Enhancements = (props) => {
  const [locale] = useAppLocale();

  const i18n = () => localize(TRANSLATION, locale());

  return (
    <Show when={props.items?.length > 0}>
      <div class="dc20-enhancements">
        <h3>{i18n().enhancements}</h3>
        <ul>
          <For each={props.items}>
            {(enhancement) =>
              <li class="dc20-enhancement">
                <div class="dc20-enhancement-heading">
                  <strong>{localizedText(enhancement.name, locale())}</strong>
                  <div class="combat-tags">
                    <Show when={dc20PriceText(enhancement.price, locale())}>
                      {(cost) => <span class="combat-modifier">{cost()}</span>}
                    </Show>
                    <Show when={enhancement.repeatable}>
                      <span class="combat-modifier">{i18n().repeatable}</span>
                    </Show>
                  </div>
                </div>
                <p>{localizedText(enhancement.description, locale())}</p>
              </li>
            }
          </For>
        </ul>
      </div>
    </Show>
  );
};
