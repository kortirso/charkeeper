import { Dynamic } from 'solid-js/web';

import { D4 } from './dices/D4';
import { D6 } from './dices/D6';
import { D8 } from './dices/D8';
import { D10 } from './dices/D10';
import { D12 } from './dices/D12';
import { D20 } from './dices/D20';

const DICE = { D4, D6, D8, D10, D12, D20, D100: D20 };

export const DiceIcon = (props) => (
  <Dynamic
    component={DICE[String(props.type || '').toUpperCase()] || D6}
    width={props.size}
    height={props.size}
    mode={props.mode}
  />
);
