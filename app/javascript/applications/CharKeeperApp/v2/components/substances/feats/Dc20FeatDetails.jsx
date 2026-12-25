import { For, Show } from 'solid-js';

import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';

const TRANSLATION = {
  en: {
    range: 'Range',
    spaces: 'sp.',
    self: 'Self',
    martial: 'Martial enhancements',
    magical: 'Magical enhancements',
    repeatable: 'Repeatable',
    sustained: 'Sustained',
    ap: 'AP',
    mp: 'MP',
    sp: 'SP'
  },
  ru: {
    range: 'Дальность',
    spaces: 'кл.',
    self: 'На себя',
    martial: 'Боевые улучшения',
    magical: 'Магические улучшения',
    repeatable: 'Многократное',
    sustained: 'Поддержание',
    ap: 'ОД',
    mp: 'ОМ',
    sp: 'ОВ'
  },
  es: {
    range: 'Alcance',
    spaces: 'esp.',
    self: 'Personal',
    martial: 'Mejoras marciales',
    magical: 'Mejoras mágicas',
    repeatable: 'Repetible',
    sustained: 'Mantenido',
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

export const dc20RangeText = (range, locale) => {
  const value = String(localizedText(range, locale) ?? '').trim();
  if (!value) return '';

  const labels = localize(TRANSLATION, locale);
  const spaces = value.match(/^(\d+(?:\.\d+)?)(?:\s+spaces?)?$/i);
  if (/^(self|0)$/i.test(value)) return `${labels.range} · ${labels.self}`;

  return `${labels.range} · ${spaces ? `${spaces[1]} ${labels.spaces}` : value}`;
};

export const Dc20Range = (props) => {
  const [locale] = useAppLocale();

  return (
    <Show when={dc20RangeText(props.value, locale())}>
      {(text) => <span class="dc20-detail">{text()}</span>}
    </Show>
  );
};

export const Dc20Enhancements = (props) => {
  const [locale] = useAppLocale();

  const i18n = () => localize(TRANSLATION, locale());

  return (
    <Show when={props.items?.length > 0}>
      <div class="dc20-enhancements">
        <h3>{props.spell ? i18n().magical : i18n().martial}</h3>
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
                    <Show when={enhancement.sustained}>
                      <span class="combat-modifier">{i18n().sustained}</span>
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
