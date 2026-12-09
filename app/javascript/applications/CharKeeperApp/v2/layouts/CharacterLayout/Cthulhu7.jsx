import { createMemo } from 'solid-js';

import { Combat, Notes, Feats } from '../../components';
import { Character, Cthulhu7Backstory, Cthulhu7Equipment, Cthulhu7General, Cthulhu7Resources } from '../../layouts';
import { useAppLocale } from '../../context';
import { localize } from '../../helpers';

const TRANSLATION = {
  en: {
    backstory: 'Backstory',
    general: 'General',
    combat: 'Combat',
    equipment: 'Equipment',
    notes: 'Notes',
    feats: 'Feats'
  },
  ru: {
    backstory: 'Биография',
    general: 'Основное',
    combat: 'Сражение',
    equipment: 'Экипировка',
    notes: 'Заметки',
    feats: 'Черты'
  },
  es: {
    backstory: 'Trasfondo',
    general: 'General',
    combat: 'Combate',
    equipment: 'Equipo',
    notes: 'Notas',
    feats: 'Dotes'
  }
};

export const Cthulhu7 = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const tabs = createMemo(() => [
    { id: 'general', label: i18n().general, component: Cthulhu7General },
    { id: 'combat', label: i18n().combat, component: Combat, props: { summary: Cthulhu7Resources } },
    { id: 'feats', label: i18n().feats, component: Feats },
    { id: 'backstory', label: i18n().backstory, component: Cthulhu7Backstory },
    { id: 'equipment', label: i18n().equipment, component: Cthulhu7Equipment },
    { id: 'notes', label: i18n().notes, component: Notes }
  ]);

  return <Character character={props.character} tabs={tabs()} onCharacterUpdated={props.onCharacterUpdated} />;
};
