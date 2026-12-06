import { createMemo } from 'solid-js';

import { Combat, Notes } from '../../components';
import { Character, Dnd5Equipment, Dnd5General, DndResources } from '../../layouts';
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
};

export const Dnd5 = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const tabs = createMemo(() => [
    { id: 'general', label: i18n().general, component: Dnd5General },
    { id: 'combat', label: i18n().combat, component: Combat, props: { summary: DndResources, config: { rangeUnit: 'feet' } } },
    { id: 'equipment', label: i18n().equipment, component: Dnd5Equipment },
    { id: 'notes', label: i18n().notes, component: Notes }
  ]);

  return <Character character={props.character} tabs={tabs()} onCharacterUpdated={props.onCharacterUpdated} />;
};
