import { createMemo } from 'solid-js';

import { Bonuses, Feats, Notes } from '../../components';
import { Character, Dnd2024Equipment, Dnd2024General, Dnd2024Spells, DndCombat, DndLeveling, DndProficiencies, DndCraft } from '../../layouts';
import { useDndLocale } from './Dnd5/locale';
import { dndMapping } from './Dnd5/mapping';
import { localize } from '../../helpers';

const TRANSLATION = {
  en: {
    general: 'General',
    combat: 'Combat',
    spells: 'Spells',
    feats: 'Feats',
    bonuses: 'Bonuses',
    equipment: 'Equipment',
    proficiencies: 'Proficiencies',
    craft: 'Crafting',
    notes: 'Notes'
  },
  ru: {
    general: 'Основное',
    combat: 'Сражение',
    spells: 'Заклинания',
    feats: 'Черты',
    bonuses: 'Бонусы',
    equipment: 'Экипировка',
    proficiencies: 'Владения',
    craft: 'Крафт',
    notes: 'Заметки'
  },
  es: {
    general: 'General',
    combat: 'Combate',
    spells: 'Conjuros',
    feats: 'Dotes',
    bonuses: 'Bonificaciones',
    equipment: 'Equipo',
    proficiencies: 'Competencias',
    craft: 'Fabricación',
    notes: 'Notas'
  }
};

export const Dnd2024 = (props) => {
  const currentLocale = useDndLocale();

  const i18n = createMemo(() => localize(TRANSLATION, currentLocale()));

  const mapping = createMemo(() => dndMapping(currentLocale()));
  const tabs = createMemo(() => [
    { id: 'general', label: i18n().general, component: Dnd2024General },
    { id: 'combat', label: i18n().combat, component: DndCombat },
    { id: 'spells', label: i18n().spells, component: Dnd2024Spells },
    { id: 'feats', label: i18n().feats, component: Feats, props: { mapping: mapping() } },
    { id: 'equipment', label: i18n().equipment, component: Dnd2024Equipment, props: { mapping: mapping() } },
    { id: 'proficiencies', label: i18n().proficiencies, component: DndProficiencies },
    { id: 'craft', label: i18n().craft, component: DndCraft },
    { id: 'bonuses', label: i18n().bonuses, component: Bonuses, props: {
      mapping: mapping(),
      variables: ['str', 'dex', 'con', 'int', 'wis', 'cha', 'proficiency_bonus', 'level', 'no_body_armor', 'no_armor', 'paladin_level']
    } },
    { id: 'notes', label: i18n().notes, component: Notes }
  ]);

  return <Character character={props.character} tabs={tabs()} levelingComponent={DndLeveling} onCharacterUpdated={props.onCharacterUpdated} />;
};
