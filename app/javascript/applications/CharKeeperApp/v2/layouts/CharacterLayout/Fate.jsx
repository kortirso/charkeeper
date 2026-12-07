import { createMemo } from 'solid-js';

import { Notes, Feats } from '../../components';
import { Character, FateAspects, FateHealth, FateSkillsAndStunts } from '../../layouts';
import { useAppLocale } from '../../context';
import { localize } from '../../helpers';

const TRANSLATION = {
  en: {
    general: 'General',
    health: 'Health',
    skills: 'Skills & stunts',
    notes: 'Notes',
    feats: 'Feats'
  },
  ru: {
    general: 'Основное',
    health: 'Здоровье',
    skills: 'Навыки и трюки',
    notes: 'Заметки',
    feats: 'Черты'
  },
  es: {
    general: 'General',
    health: 'Salud',
    skills: 'Habilidades y trucos',
    notes: 'Notas',
    feats: 'Dotes'
  }
};

export const Fate = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const tabs = createMemo(() => [
    { id: 'general', label: i18n().general, component: FateAspects },
    { id: 'skills', label: i18n().skills, component: FateSkillsAndStunts },
    { id: 'health', label: i18n().health, component: FateHealth },
    { id: 'feats', label: i18n().feats, component: Feats },
    { id: 'notes', label: i18n().notes, component: Notes }
  ]);

  return <Character character={props.character} tabs={tabs()} onCharacterUpdated={props.onCharacterUpdated} />;
};
