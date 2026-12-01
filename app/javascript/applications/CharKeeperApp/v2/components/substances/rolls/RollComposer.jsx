import { Match, Switch } from 'solid-js';

import { DaggerheartRoll } from './providers/DaggerheartRoll';
import { Pathfinder2Roll } from './providers/Pathfinder2Roll';

export const RollComposer = (props) => (
  <Switch>
    <Match when={props.scenario.provider === 'pathfinder2'}>
      <Pathfinder2Roll character={props.character} scenario={props.scenario} />
    </Match>
    <Match when={props.scenario.provider === 'daggerheart'}>
      <DaggerheartRoll character={props.character} scenario={props.scenario} />
    </Match>
  </Switch>
);
