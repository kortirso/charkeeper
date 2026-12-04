import { For } from 'solid-js';

import { RollDie } from './RollDie';

const DICE_TYPES = ['D4', 'D6', 'D8', 'D10', 'D12', 'D20', 'D100'];

export const RollDicePicker = (props) => (
  <fieldset class="custom-roll-picker">
    <legend>{props.label}</legend>
    <div>
      <For each={props.types || DICE_TYPES}>
        {(type) =>
          <RollDie
            size={48}
            type={type}
            ariaLabel={`${props.label}: ${type}`}
            title={`${props.label}: ${type}`}
            onReroll={() => props.onAdd(type)}
          />
        }
      </For>
    </div>
  </fieldset>
);
