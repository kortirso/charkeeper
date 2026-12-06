import { createMemo } from 'solid-js';

import { Combat, Notes } from '../../components';
import { Character, NimbleEquipment, NimbleGeneral, NimbleResources } from '../../layouts';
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

export const Nimble = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const tabs = createMemo(() => [
    { id: 'general', label: i18n().general, component: NimbleGeneral },
    { id: 'combat', label: i18n().combat, component: Combat, props: { summary: NimbleResources, config: { maxAdvantage: 10, rangeUnit: 'squares' } } },
    { id: 'equipment', label: i18n().equipment, component: NimbleEquipment },
    { id: 'notes', label: i18n().notes, component: Notes }
  ]);

  return <Character character={props.character} tabs={tabs()} onCharacterUpdated={props.onCharacterUpdated} />;
};
