import { createMemo, createSignal, Show } from 'solid-js';

import { Checkbox, Input } from '../../../../components';
import { useAppLocale } from '../../../../context';
import { localize } from '../../../../helpers';
import { D20Roll } from './D20Roll';

const TRANSLATION = {
  en: {
    previous: 'Previous attacks this turn',
    dual: 'Different weapon · advantage once per turn',
    grip: 'Two-handed grip (+2)',
    flank: 'Pinpoint · flanked target (+2)',
    draw: 'Quick Draw · advantage once per combat',
    close: 'Unwieldy · within 1 space'
  },
  ru: {
    previous: 'Предыдущие атаки в этом ходу',
    dual: 'Другое оружие · преимущество раз за ход',
    grip: 'Хват двумя руками (+2)',
    flank: 'Точность · цель зажата с флангов (+2)',
    draw: 'Быстрое извлечение · преимущество раз за бой',
    close: 'Громоздкое · в пределах 1 клетки'
  },
  es: {
    previous: 'Ataques previos este turno',
    dual: 'Otra arma · ventaja una vez por turno',
    grip: 'A dos manos (+2)',
    flank: 'Precisión · objetivo flanqueado (+2)',
    draw: 'Desenfundado rápido · ventaja una vez por combate',
    close: 'Aparatosa · a 1 espacio'
  }
};

export const Dc20AttackRoll = (props) => {
  const [previous, setPrevious] = createSignal(0);
  const [dual, setDual] = createSignal(false);
  const [grip, setGrip] = createSignal(false);
  const [flank, setFlank] = createSignal(false);
  const [draw, setDraw] = createSignal(false);
  const [close, setClose] = createSignal(false);

  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const tags = () => props.scenario.tags || {};

  const scenario = createMemo(() => {
    const advantage = (props.scenario.initialAdvantage || 0) - previous() + Number(dual() && previous() > 0) + Number(draw()) - Number(close());

    return {
      ...props.scenario,
      bonus: props.scenario.bonus + (grip() ? 2 : 0) + (flank() ? 2 : 0),
      initialAdvantage: Math.max(-props.scenario.maxAdvantage, advantage)
    };
  });

  return (
    <>
      <div class="dc20-attack-options">
        <Input
          type="number"
          min="0"
          max="10"
          inputmode="numeric"
          label={i18n().previous}
          value={previous()}
          onInput={(value) => setPrevious(Math.max(0, Math.min(10, Number.parseInt(value, 10) || 0)))}
        />
        <Show when={props.scenario.dualWield && previous() > 0}>
          <Checkbox label={i18n().dual} checked={dual()} onChange={setDual} />
        </Show>
        <Show when={tags().Versatile}>
          <Checkbox label={i18n().grip} checked={grip()} onChange={setGrip} />
        </Show>
        <Show when={tags().Pinpoint}>
          <Checkbox label={i18n().flank} checked={flank()} onChange={setFlank} />
        </Show>
        <Show when={tags()['Quick Draw']}>
          <Checkbox label={i18n().draw} checked={draw()} onChange={setDraw} />
        </Show>
        <Show when={tags().Unwieldy}>
          <Checkbox label={i18n().close} checked={close()} onChange={setClose} />
        </Show>
      </div>
      <Show when={scenario()} keyed>
        {(settings) => <D20Roll {...props} scenario={settings} />}
      </Show>
    </>
  );
};
