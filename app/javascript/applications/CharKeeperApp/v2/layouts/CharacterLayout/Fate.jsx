import { createMemo } from 'solid-js';

import { Notes } from '../../components';
import { Character, FateGeneral } from '../../layouts';
import { useAppLocale } from '../../context';
import { localize } from '../../helpers';

const TRANSLATION = {
  en: {
    general: 'General',
    notes: 'Notes'
  },
  ru: {
    general: 'Основное',
    notes: 'Заметки'
  },
  es: {
    general: 'General',
    notes: 'Notas'
  }
};

export const Fate = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const tabs = createMemo(() => [
    { id: 'general', label: i18n().general, component: FateGeneral },
    { id: 'notes', label: i18n().notes, component: Notes }
  ]);

  return <Character character={props.character} tabs={tabs()} onCharacterUpdated={props.onCharacterUpdated} />;
};
