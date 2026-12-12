import { createMemo } from 'solid-js';

import { Bonuses, Combat, Feats, Notes } from '../../components';
import {
  Character, DaggerheartCompanion, DaggerheartDomainCards, DaggerheartGeneral, DaggerheartEquipment, DaggerheartResources
} from '../../layouts';
import { useAppLocale } from '../../context';
import { localize } from '../../helpers';
import { DaggerheartSettings } from './Daggerheart/Settings';
import { DaggerheartLeveling } from './Daggerheart/Leveling';

const TRANSLATION = {
  en: {
    general: 'General',
    combat: 'Combat',
    companion: 'Companion',
    domainCards: 'Domain cards',
    feats: 'Feats',
    bonuses: 'Bonuses',
    equipment: 'Equipment',
    notes: 'Notes'
  },
  ru: {
    general: 'Основное',
    combat: 'Сражение',
    companion: 'Питомец',
    domainCards: 'Карты доменов',
    feats: 'Черты',
    bonuses: 'Бонусы',
    equipment: 'Экипировка',
    notes: 'Заметки'
  },
  es: {
    general: 'General',
    combat: 'Combate',
    companion: 'Compañero',
    domainCards: 'Cartas de Dominio',
    feats: 'Dotes',
    bonuses: 'Bonificaciones',
    equipment: 'Equipo',
    notes: 'Notas'
  }
}

const MAPPING = {
  en: {
    str: 'Strength',
    agi: 'Agility',
    fin: 'Finesse',
    ins: 'Instinct',
    pre: 'Presence',
    know: 'Knowledge',
    health_max: 'Health',
    stress_max: 'Stress',
    hope_max: 'Hope',
    evasion: 'Evasion',
    armor_score: 'Armor score',
    'damage_thresholds.major': 'Major threshold',
    'damage_thresholds.severe': 'Severe threshold',
    attack: 'Attacks',
    proficiency: 'Proficiency',
    damage: 'Damage',
    spell_bonus: 'Spellcast',
    loadout: 'Loadout'
  },
  ru: {
    str: 'Сила',
    agi: 'Проворность',
    fin: 'Искусность',
    ins: 'Инстинкт',
    pre: 'Влияние',
    know: 'Знание',
    health_max: 'Здоровье',
    stress_max: 'Стресс',
    hope_max: 'Надежда',
    evasion: 'Уклонение',
    armor_score: 'Ячейки брони',
    'damage_thresholds.major': 'Порог ощутимого урона',
    'damage_thresholds.severe': 'Порог тяжёлого урона',
    attack: 'Бонус атаки',
    proficiency: 'Мастерство',
    damage: 'Бонус урона',
    spell_bonus: 'Характеристика заклинателя',
    loadout: 'Инвентарь'
  },
  es: {
    str: 'Fuerza',
    agi: 'Agilidad',
    fin: 'Sutileza',
    ins: 'Instinto',
    pre: 'Presencia',
    know: 'Conocimiento',
    health_max: 'Salud',
    stress_max: 'Estrés',
    hope_max: 'Esperanza',
    evasion: 'Evasión',
    armor_score: 'Ranuras de armadura',
    'damage_thresholds.major': 'Umbral mayor',
    'damage_thresholds.severe': 'Umbral severo',
    attack: 'Ataques',
    proficiency: 'Competencia',
    damage: 'Daño',
    spell_bonus: 'Lanzamiento de conjuros',
    loadout: 'Equipamiento'
  }
};

export const Daggerheart = (props) => {
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const tabs = createMemo(() => [
    { id: 'general', label: i18n().general, component: DaggerheartGeneral },
    { id: 'combat', label: i18n().combat, component: Combat, props: { mapping: MAPPING, summary: DaggerheartResources } },
    { id: 'feats', label: i18n().feats, component: Feats, props: { mapping: MAPPING } },
    { id: 'domainCards', label: i18n().domainCards, component: DaggerheartDomainCards },
    { id: 'equipment', label: i18n().equipment, component: DaggerheartEquipment, props: { mapping: MAPPING } },
    {
      id: 'companion',
      label: i18n().companion,
      component: DaggerheartCompanion,
      when: (character) => character?.can_have_companion
    },
    { id: 'bonuses', label: i18n().bonuses, component: Bonuses, props: {
      mapping: MAPPING,
      variables: ['str', 'agi', 'fin', 'ins', 'pre', 'know', 'level', 'no_armor', 'no_weapon', 'proficiency', 'tier', 'stress_marked', 'health_marked', 'spellcast']
    } },
    { id: 'notes', label: i18n().notes, component: Notes }
  ]);

  return (
    <Character
      character={props.character}
      tabs={tabs()}
      settingsComponent={DaggerheartSettings}
      levelingComponent={DaggerheartLeveling}
      onCharacterUpdated={props.onCharacterUpdated}
    />
  );
}
