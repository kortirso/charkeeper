import { createMemo } from 'solid-js';

import { Combat, Feats, Notes } from '../../components';
import { Character, FalloutEquipment, FalloutGeneral, FalloutResources } from '../../layouts';
import { useAppLocale } from '../../context';
import { localize } from '../../helpers';

const TRANSLATION = {
  en: {
    general: 'General',
    combat: 'Combat',
    feats: 'Feats',
    equipment: 'Equipment',
    notes: 'Notes'
  },
  ru: {
    general: 'Основное',
    combat: 'Сражение',
    feats: 'Черты',
    equipment: 'Экипировка',
    notes: 'Заметки'
  },
  es: {
    general: 'General',
    combat: 'Combate',
    feats: 'Dotes',
    equipment: 'Equipo',
    notes: 'Notas'
  }
};

export const Fallout = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const tabs = createMemo(() => [
    { id: 'general', label: i18n().general, component: FalloutGeneral },
    { id: 'combat', label: i18n().combat, component: Combat, props: { summary: FalloutResources } },
    { id: 'feats', label: i18n().feats, component: Feats },
    { id: 'equipment', label: i18n().equipment, component: FalloutEquipment },
    { id: 'notes', label: i18n().notes, component: Notes }
  ]);

  return <Character character={props.character} tabs={tabs()} onCharacterUpdated={props.onCharacterUpdated} />;
};
