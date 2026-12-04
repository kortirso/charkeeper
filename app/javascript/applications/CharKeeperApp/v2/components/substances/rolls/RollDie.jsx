import { DiceIcon } from '../../../assets';

export const RollDie = (props) => (
  <button
    type="button"
    class="roll-die"
    classList={{ discarded: props.discarded, rerollable: Boolean(props.onReroll) }}
    disabled={props.disabled}
    aria-label={props.ariaLabel}
    title={props.title}
    onClick={(event) => props.onReroll?.(event)}
  >
    <span class="roll-die-visual">
      <DiceIcon type={props.type} size={props.size || 48} mode={props.mode} />
      <strong>{props.value ?? String(props.type).toUpperCase()}</strong>
    </span>
  </button>
);
