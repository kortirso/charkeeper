import { createMemo, Show } from 'solid-js';

import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';
import config from '../../../data/dc20.json';

const TRANSLATION = {
  en: {
    equipment: 'Equipped without training',
    attack: 'Disadvantage on attack checks.',
    spell: 'Disadvantage on spell checks.',
    focus: 'Spell focus properties require focus training.'
  },
  ru: {
    equipment: 'Экипировка без владения',
    attack: 'Помеха на проверки атаки.',
    spell: 'Помеха на проверки заклинания.',
    focus: 'Для использования свойств фокуса требуется владение фокусировкой.'
  },
  es: {
    equipment: 'Equipo sin entrenamiento',
    attack: 'Desventaja en las pruebas de ataque.',
    spell: 'Desventaja en las pruebas de conjuro.',
    focus: 'Las propiedades del foco requieren entrenamiento.'
  }
};

export const Dc20TrainingWarning = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const untrained = () => props.character.untrained_equipment || [];
  const equipment = createMemo(() => untrained()
    .filter((type) => type !== 'focuses')
    .map((type) => config.combatExpertise[type] ? localize(config.combatExpertise[type].name, locale()) : type)
    .join(', '));

  return (
    <>
      <Show when={equipment()}>
        <p class="leveling-warning">{i18n().equipment} ({equipment()}). {props.spell ? i18n().spell : i18n().attack}</p>
      </Show>
      <Show when={props.spell && untrained().includes('focuses')}>
        <p class="leveling-warning">{i18n().focus}</p>
      </Show>
    </>
  );
};
