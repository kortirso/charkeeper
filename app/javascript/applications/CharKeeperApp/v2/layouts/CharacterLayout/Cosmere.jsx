import { createMemo } from 'solid-js';

import { Notes } from '../../components';
import { Character, CosmereEquipment, CosmereGeneral } from '../../layouts';
import { useAppLocale } from '../../context';
import { localize } from '../../helpers';

const TRANSLATION = {
  en: {
    general: 'General',
    equipment: 'Equipment',
    notes: 'Notes'
  },
  ru: {
    general: 'Основное',
    equipment: 'Экипировка',
    notes: 'Заметки'
  },
  es: {
    general: 'General',
    equipment: 'Equipo',
    notes: 'Notas'
  }
};

export const Cosmere = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const tabs = createMemo(() => [
    { id: 'general', label: i18n().general, component: CosmereGeneral },
    { id: 'equipment', label: i18n().equipment, component: CosmereEquipment },
    { id: 'notes', label: i18n().notes, component: Notes }
  ]);

  return <Character character={props.character} tabs={tabs()} />;
};
