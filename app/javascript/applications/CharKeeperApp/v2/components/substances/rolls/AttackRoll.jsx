import { createMemo, createSignal, Show } from 'solid-js';
import { Dynamic } from 'solid-js/web';

import { Button, Checkbox } from '../../../components';
import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';

import { DamageRoll } from './DamageRoll';
import { CosmereRoll } from './providers/CosmereRoll';
import { CthulhuRoll } from './providers/CthulhuRoll';
import { D20Roll } from './providers/D20Roll';
import { Dc20AttackRoll } from './providers/Dc20AttackRoll';
import { DaggerheartRoll } from './providers/DaggerheartRoll';
import { FalloutRoll } from './providers/FalloutRoll';
import { NimbleRoll } from './providers/NimbleRoll';

const TRANSLATION = {
  en: {
    attack: 'Attack',
    rollAttack: 'Roll attack',
    rollTogether: 'Roll attack and damage',
    withDamage: 'Roll damage with attack'
  },
  ru: {
    attack: 'Атака',
    rollAttack: 'Бросить атаку',
    rollTogether: 'Бросить атаку и урон',
    withDamage: 'Бросать урон вместе с атакой'
  },
  es: {
    attack: 'Ataque',
    rollAttack: 'Tirar ataque',
    rollTogether: 'Tirar ataque y daño',
    withDamage: 'Tirar daño junto con el ataque'
  }
};

const COMPONENTS = {
  cosmere: CosmereRoll,
  cthulhu7: CthulhuRoll,
  daggerheart: DaggerheartRoll,
  dc20: Dc20AttackRoll,
  fallout: FalloutRoll,
  nimble: NimbleRoll
};

export const AttackRoll = (props) => {
  const [withDamage, setWithDamage] = createSignal(Boolean(props.scenario.damage)); // eslint-disable-line solid/reactivity
  const [critical, setCritical] = createSignal(false);
  const [pending, setPending] = createSignal(false);

  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));
  const component = () => COMPONENTS[props.scenario.provider] || D20Roll;

  let performAttack;
  let performDamage;

  const registerAttack = (action) => {
    performAttack = action;
  };

  const registerDamage = (action) => {
    performDamage = action;
  };

  const performRoll = async () => {
    if (!performAttack) return;

    setPending(true);
    const actions = [performAttack()];
    if (withDamage() && performDamage) actions.push(performDamage());
    const [attackResult] = await Promise.all(actions);
    setCritical(attackResult?.status === 'crit_success');
    setPending(false);
  };

  return (
    <div class="attack-roll">
      <section class="attack-roll-step">
        <h3>{i18n().attack}</h3>
        <Dynamic
          component={component()}
          character={props.character}
          scenario={props.scenario}
          embedded
          onReady={registerAttack}
        />
      </section>
      <Show when={props.scenario.damage}>
        <div class="attack-roll-policy">
          <Checkbox
            checked={withDamage()}
            label={i18n().withDamage}
            onChange={setWithDamage}
          />
        </div>
      </Show>
      <Show when={props.scenario.damage && withDamage()}>
        <DamageRoll
          character={props.character}
          scenario={props.scenario.damage}
          critical={critical()}
          embedded
          onReady={registerDamage}
        />
      </Show>
      <div class="attack-roll-action">
        <Button class="roll-submit" disabled={pending()} onClick={performRoll}>
          {withDamage() ? i18n().rollTogether : i18n().rollAttack}
        </Button>
      </div>
    </div>
  );
};
