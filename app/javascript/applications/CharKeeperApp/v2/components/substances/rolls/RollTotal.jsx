import { Show } from 'solid-js';

export const RollTotal = (props) => (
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
        <strong>{props.result.total}</strong>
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
