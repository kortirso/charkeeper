import { createMemo } from 'solid-js';

import { DndGeneral } from '../../../layouts';
import { localize, translate } from '../../../helpers';
import config from '../../../data/dnd2024.json';
import { useDndLocale } from '../Dnd5/locale';

const TRANSLATION = {
  en: {
    background: 'Distribute 3 points among at least two of these abilities',
    boosts: 'Ability points available',
    remaining: 'Points left',
    anyAbility: 'Any ability',
    anySkill: 'Choose any skills',
    skills: 'Choose skills from the list'
  },
  ru: {
    background: 'Распределите 3 очка между двумя или тремя характеристиками',
    boosts: 'Доступно очков характеристик',
    remaining: 'Осталось очков',
    anyAbility: 'Любая характеристика',
    anySkill: 'Выберите любые навыки',
    skills: 'Выберите навыки из списка'
  },
  es: {
    background: 'Reparte 3 puntos entre al menos dos de estas características',
    boosts: 'Puntos de característica disponibles',
    remaining: 'Puntos restantes',
    anyAbility: 'Cualquier característica',
    anySkill: 'Elige habilidades cualesquiera',
    skills: 'Elige habilidades de la lista'
  }
};

export const Dnd2024General = (props) => {
  const currentLocale = useDndLocale();
  const i18n = createMemo(() => localize(TRANSLATION, currentLocale()));

  const names = (values, slugs) => {
    const labels = translate(values, currentLocale());
    return slugs?.map((slug) => labels[slug] || slug).join(', ');
  };

  const abilityHint = (draft) => {
    const character = props.character;
    const choices = character.ability_boosts;
    const spending = (slugs) => draft ? slugs.reduce((sum, slug) =>
      sum + Math.max(0, draft[slug] - character.abilities[slug]), 0
    ) : 0;

    if (character.leveling_ability_boosts > 0) {
      const allowed = character.leveling_ability_boosts_list?.length ? character.leveling_ability_boosts_list : choices;
      const list = allowed?.length ? names(config.abilities, allowed) : i18n().anyAbility;
      const points = character.leveling_ability_boosts - spending(allowed?.length ? allowed : Object.keys(config.abilities));
      return `${draft ? i18n().remaining : i18n().boosts}: ${points} · ${list}`;
    }
    if (choices?.length) {
      const hint = `${i18n().background}: ${names(config.abilities, choices)}`;
      return draft ? `${hint} · ${i18n().remaining}: ${3 - spending(choices)}` : hint;
    }
  };

  const skillHint = createMemo(() => {
    const character = props.character;
    return [
      character.any_skill_boosts > 0 && `${i18n().anySkill}: ${character.any_skill_boosts}`,
      character.skill_boosts > 0 && `${i18n().skills}: ${character.skill_boosts} · ${names(config.skills, character.skill_boosts_list)}`
    ].filter(Boolean).join(' · ');
  });

  return <DndGeneral {...props} abilityHint={abilityHint()} editorNotice={abilityHint() ? abilityHint : undefined} skillHint={skillHint()} />;
};
