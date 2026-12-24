import { createMemo } from 'solid-js';

import { Feats, Notes } from '../../components';
import { Character, Dnd5Equipment, DndGeneral, DndCombat, DndSpells, DndLeveling, DndProficiencies } from '../../layouts';
import { useDndLocale } from './Dnd5/locale';
import { dndMapping } from './Dnd5/mapping';
import { localize } from '../../helpers';

const TRANSLATION = {
  en: {
    general: 'General',
    combat: 'Combat',
    spells: 'Spells',
    feats: 'Feats',
    equipment: 'Equipment',
    proficiencies: 'Proficiencies',
    notes: 'Notes'
  },
  ru: {
    general: 'Основное',
    combat: 'Сражение',
    spells: 'Заклинания',
    feats: 'Черты',
    equipment: 'Экипировка',
    proficiencies: 'Владения',
    notes: 'Заметки'
  },
  es: {
    general: 'General',
    combat: 'Combate',
    spells: 'Conjuros',
    feats: 'Dotes',
    equipment: 'Equipo',
    proficiencies: 'Competencias',
    notes: 'Notas'
  }
};

export const Dnd5 = (props) => {
  const currentLocale = useDndLocale();

  const i18n = createMemo(() => localize(TRANSLATION, currentLocale()));

  const mapping = createMemo(() => dndMapping(currentLocale()));
  const tabs = createMemo(() => [
    { id: 'general', label: i18n().general, component: DndGeneral },
    { id: 'combat', label: i18n().combat, component: DndCombat },
    { id: 'feats', label: i18n().feats, component: Feats, props: { mapping: mapping() } },
    { id: 'equipment', label: i18n().equipment, component: Dnd5Equipment },
    { id: 'spells', label: i18n().spells, component: DndSpells },
    { id: 'proficiencies', label: i18n().proficiencies, component: DndProficiencies },
    { id: 'notes', label: i18n().notes, component: Notes }
  ]);

  return <Character character={props.character} tabs={tabs()} levelingComponent={DndLeveling} onCharacterUpdated={props.onCharacterUpdated} />;
};
