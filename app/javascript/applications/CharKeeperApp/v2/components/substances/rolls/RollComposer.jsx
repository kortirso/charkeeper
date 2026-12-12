import { Match, Switch } from 'solid-js';

import { AttackRoll } from './AttackRoll';
import { DamageRoll } from './DamageRoll';
import { HeaderRoll } from './HeaderRoll';
import { DaggerheartRoll } from './providers/DaggerheartRoll';
import { CustomRoll } from './providers/CustomRoll';
import { CosmereRoll } from './providers/CosmereRoll';
import { CthulhuRoll } from './providers/CthulhuRoll';
import { D20Roll } from './providers/D20Roll';
import { FateRoll } from './providers/FateRoll';

export const RollComposer = (props) => (
  <Switch>
    <Match when={props.scenario.kind === 'damage'}>
      <DamageRoll character={props.character} scenario={props.scenario} />
    </Match>
    <Match when={props.scenario.kind === 'attack'}>
      <AttackRoll character={props.character} scenario={props.scenario} />
    </Match>
    <Match when={props.scenario.provider === 'header'}>
      <HeaderRoll character={props.character} scenario={props.scenario} />
    </Match>
    <Match when={['pathfinder2', 'dnd5', 'dnd2024', 'nimble', 'dc20'].includes(props.scenario.provider)}>
      <D20Roll character={props.character} scenario={props.scenario} />
    </Match>
    <Match when={props.scenario.provider === 'daggerheart'}>
      <DaggerheartRoll character={props.character} scenario={props.scenario} />
    </Match>
    <Match when={props.scenario.provider === 'cosmere'}>
      <CosmereRoll character={props.character} scenario={props.scenario} />
    </Match>
    <Match when={props.scenario.provider === 'cthulhu7'}>
      <CthulhuRoll character={props.character} scenario={props.scenario} />
    </Match>
    <Match when={props.scenario.provider === 'fate'}>
      <FateRoll character={props.character} scenario={props.scenario} />
    </Match>
    <Match when={props.scenario.provider === 'custom'}>
      <CustomRoll character={props.character} />
    </Match>
  </Switch>
);
