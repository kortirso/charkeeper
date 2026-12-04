import { createMemo, createSignal, Show } from 'solid-js';
import { Dynamic } from 'solid-js/web';

import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';

import { CustomRoll } from './providers/CustomRoll';
import { CosmereRoll } from './providers/CosmereRoll';
import { CthulhuRoll } from './providers/CthulhuRoll';
import { D20Roll } from './providers/D20Roll';
import { DaggerheartRoll } from './providers/DaggerheartRoll';
import { RollModeControl } from './RollModeControl';

const TRANSLATION = {
  en: {
    custom: 'Custom',
    mode: 'Roll type',
    system: 'System'
  },
  ru: {
    custom: 'Произвольный',
    mode: 'Тип броска',
    system: 'Системный'
  },
  es: {
    custom: 'Personalizada',
    mode: 'Tipo de tirada',
    system: 'Sistema'
  }
};

const D20_PROVIDERS = ['pathfinder2', 'dnd5', 'dnd2024', 'nimble', 'dc20'];
const SYSTEM_COMPONENTS = {
  cosmere: CosmereRoll,
  cthulhu7: CthulhuRoll,
  daggerheart: DaggerheartRoll
};

export const HeaderRoll = (props) => {
  const [mode, setMode] = createSignal('custom');

  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const modes = createMemo(() => [
    { value: 'custom', label: i18n().custom },
    { value: 'system', label: i18n().system }
  ]);

  const systemProvider = () => props.scenario.systemProvider;
  const systemComponent = () => D20_PROVIDERS.includes(systemProvider()) ? D20Roll : SYSTEM_COMPONENTS[systemProvider()];

  const systemScenario = createMemo(() => ({
    provider: systemProvider(),
    command: '/check attr empty',
    bonus: 0,
    maxAdvantage: ['nimble', 'dc20'].includes(systemProvider()) ? 10 : 1,
    initialType: 'special',
    lockType: true,
    allowTargetInput: systemProvider() === 'cthulhu7'
  }));

  return (
    <Show
      when={systemComponent()}
      fallback={<CustomRoll character={props.character} />}
    >
      <div class="roll-header-mode-control">
        <RollModeControl label={i18n().mode} options={modes()} value={mode()} onChange={setMode} />
      </div>
      <Dynamic
        component={mode() === 'custom' ? CustomRoll : systemComponent()}
        character={props.character}
        scenario={systemScenario()}
      />
    </Show>
  );
};
