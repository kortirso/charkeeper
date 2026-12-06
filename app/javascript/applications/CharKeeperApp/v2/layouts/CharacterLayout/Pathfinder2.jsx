import { createMemo } from 'solid-js';

import { Combat, Notes } from '../../components';
import { Character, Pathfinder2General, Pathfinder2Equipment, Pathfinder2Resources } from '../../layouts';
import { useAppLocale } from '../../context';
import { localize } from '../../helpers';

const TRANSLATION = {
  en: {
    general: 'General',
    combat: 'Combat',
    equipment: 'Equipment',
    notes: 'Notes'
  },
  ru: {
    general: 'Основное',
    combat: 'Сражение',
    equipment: 'Экипировка',
    notes: 'Заметки'
  },
  es: {
    general: 'General',
    combat: 'Combate',
    equipment: 'Equipo',
    notes: 'Notas'
  }
}

export const Pathfinder2 = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const tabs = createMemo(() => [
    { id: 'general', label: i18n().general, component: Pathfinder2General },
    { id: 'combat', label: i18n().combat, component: Combat, props: { summary: Pathfinder2Resources, config: { rangeUnit: 'feet' } } },
    { id: 'equipment', label: i18n().equipment, component: Pathfinder2Equipment },
    { id: 'notes', label: i18n().notes, component: Notes }
  ]);

  return <Character character={props.character} tabs={tabs()} onCharacterUpdated={props.onCharacterUpdated} />;
}
