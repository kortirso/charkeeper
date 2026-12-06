import { createMemo } from 'solid-js';

import { Combat, Notes } from '../../components';
import { Character, Dc20Equipment, Dc20General, Dc20Resources } from '../../layouts';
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

export const Dc20 = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const tabs = createMemo(() => [
    { id: 'general', label: i18n().general, component: Dc20General },
    { id: 'combat', label: i18n().combat, component: Combat, props: { summary: Dc20Resources, config: { maxAdvantage: 10, rangeUnit: 'squares' } } },
    { id: 'equipment', label: i18n().equipment, component: Dc20Equipment },
    { id: 'notes', label: i18n().notes, component: Notes }
  ]);

  return <Character character={props.character} tabs={tabs()} onCharacterUpdated={props.onCharacterUpdated} />;
};
