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
    <Show when={scenario()} keyed>
      {(currentScenario) =>
        <Sheet title={currentScenario.title} closeLabel={props.closeLabel} class="roll-sheet">
          <RollComposer character={props.character} scenario={currentScenario} />
        </Sheet>
      }
    </Show>
  );

  return { openRoll, Roll };
};
