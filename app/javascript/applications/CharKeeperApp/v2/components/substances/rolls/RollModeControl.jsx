import { For } from 'solid-js';

export const RollModeControl = (props) => (
  <div class="roll-mode-control" classList={{ 'two-options': props.options.length === 2 }} role="group" aria-label={props.label}>
    <For each={props.options}>
      {(option) =>
        <button
          type="button"
          class="roll-mode-option"
          classList={{ active: props.value === option.value }}
          aria-pressed={props.value === option.value}
          onClick={() => props.onChange(option.value)}
        >
          {option.label}
        </button>
      }
    </For>
  </div>
);
