import { createSignal, Show } from 'solid-js';

import { createSheet } from '../../../components';

import { RollComposer } from './RollComposer';

export const createRoll = () => {
  const [scenario, setScenario] = createSignal(undefined);
  const { openSheet, Sheet } = createSheet();

  const openRoll = (value) => {
    setScenario(value);
    openSheet();
  };

  const Roll = (props) => (
    <Show when={scenario()}>
      <Sheet title={scenario().title} closeLabel={props.closeLabel} class="roll-sheet">
        <RollComposer character={props.character} scenario={scenario()} />
      </Sheet>
    </Show>
  );

  return { openRoll, Roll };
};
