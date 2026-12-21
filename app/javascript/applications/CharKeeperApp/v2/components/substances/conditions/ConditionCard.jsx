import { Show } from 'solid-js';

import { Close } from '../../../assets';
import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';

const TRANSLATION = {
  en: {
    decrease: 'Decrease value',
    increase: 'Increase value',
    remove: 'Delete'
  },
  ru: {
    decrease: 'Уменьшить значение',
    increase: 'Увеличить значение',
    remove: 'Удалить'
  },
  es: {
    decrease: 'Reducir valor',
    increase: 'Aumentar valor',
    remove: 'Eliminar'
  }
};

export const ConditionCard = (props) => {
  const [locale] = useAppLocale();
  const i18n = () => localize(TRANSLATION, locale());

  return (
    <article class="condition-item">
      <div class="condition-heading">
        <strong>{props.title}</strong>
        <div class="condition-controls">
          <Show when={props.value != null}>
            <div class="condition-value">
              <Show when={props.onChange}>
                <button
                  type="button"
                  class="stepper-button"
                  aria-label={`${i18n().decrease}: ${props.title}`}
                  disabled={props.disabled || props.value <= 1}
                  onClick={() => props.onChange(-1)}
                >−</button>
              </Show>
              <span>{props.value}</span>
              <Show when={props.onChange}>
                <button
                  type="button"
                  class="stepper-button"
                  aria-label={`${i18n().increase}: ${props.title}`}
                  disabled={props.disabled}
                  onClick={() => props.onChange(1)}
                >+</button>
              </Show>
            </div>
          </Show>
          <Show when={props.onRemove}>
            <button
              type="button"
              class="condition-delete"
              aria-label={`${i18n().remove}: ${props.title}`}
              title={i18n().remove}
              disabled={props.disabled}
              onClick={() => props.onRemove()}
            ><Close size={20} /></button>
          </Show>
        </div>
      </div>
      {props.children}
    </article>
  );
};
