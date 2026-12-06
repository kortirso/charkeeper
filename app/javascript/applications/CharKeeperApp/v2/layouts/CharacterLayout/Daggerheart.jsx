import { createMemo } from 'solid-js';

import { Combat, Notes } from '../../components';
import { Character, DaggerheartGeneral, DaggerheartEquipment, DaggerheartResources } from '../../layouts';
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

export const Daggerheart = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const tabs = createMemo(() => [
    { id: 'general', label: i18n().general, component: DaggerheartGeneral },
    { id: 'combat', label: i18n().combat, component: Combat, props: { summary: DaggerheartResources } },
    { id: 'equipment', label: i18n().equipment, component: DaggerheartEquipment },
    { id: 'notes', label: i18n().notes, component: Notes }
  ]);

  return <Character character={props.character} tabs={tabs()} onCharacterUpdated={props.onCharacterUpdated} />;
}
