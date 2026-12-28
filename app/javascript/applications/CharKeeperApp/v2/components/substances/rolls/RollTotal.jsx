import { createMemo, Show } from 'solid-js';

import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';

const TRANSLATION = {
  en: {
    critical: 'Crit'
  },
  ru: {
    critical: 'Крит'
  },
  es: {
    critical: 'Crít'
  }
};

export const RollTotal = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  return (
    <Show
      when={props.result}
      fallback={
        <Show when={props.modifier !== 0}>
          <span class="roll-tray-modifier">{props.modifier > 0 ? '+' : '−'} {Math.abs(props.modifier)}</span>
        </Show>
      }
    >
      <Show when={props.modifier !== 0}>
        <span class="roll-tray-modifier">{props.modifier > 0 ? '+' : '−'} {Math.abs(props.modifier)}</span>
      </Show>
      <div class="roll-tray-total-box">
        <div class="roll-tray-total" aria-live="polite">
          <small>{props.label}</small>
          <strong>
            {props.result.total}
            <Show when={props.pathfinderCrit}>
              <p>/ {props.pathfinderCrit}</p>
              <p class="crit-label">({i18n().critical})</p>
            </Show>
          </strong>
          <Show when={props.statusLabel}>
            <span classList={{ critical: props.result.status === 'crit_success', fear: props.result.status === 'with_fear', hope: props.result.status === 'with_hope' }}
            >
              {props.statusLabel}
            </span>
          </Show>
        </div>
      </div>
    </Show>
  );
}
