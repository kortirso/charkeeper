import { createMemo, Show } from 'solid-js';

import { localize } from '../../../helpers';
import { useDndLocale } from './locale';
import { preparationRule } from './spellRules';

const TRANSLATION = {
  en: {
    longRest: 'After a long rest, you can change any prepared spells of level 1 or higher.',
    oneLongRest: 'After a long rest, you can replace one prepared spell of level 1 or higher.',
    spellbook: 'After a long rest, you can prepare a new list of level 1+ spells from your spellbook.',
    memorize: 'Choose level 1+ spells from your spellbook. After a long rest, you can replace any number. After a short rest, you can replace one.',
    known: 'When you gain a level in this class, you can replace one known spell of level 1 or higher.',
    levelUp: 'When you gain a level in this class, you can replace one prepared spell of level 1 or higher.',
    levelUpWithCantrip: 'When you gain a level in this class, you can replace one cantrip and one prepared spell of level 1 or higher.',
    arcanum: 'When you gain a Warlock level, you can replace one Mystic Arcanum spell with another of the same level.',
    cantripRest: 'You can swap one cantrip after a long rest.',
    cantripLevel: 'You can swap one cantrip when you gain a level in this class.'
  },
  ru: {
    longRest: 'После длинного отдыха можно заменить любые подготовленные заклинания 1-го уровня и выше.',
    oneLongRest: 'После длинного отдыха можно заменить одно подготовленное заклинание 1-го уровня и выше.',
    spellbook: 'После длинного отдыха можно подготовить новый список заклинаний 1-го уровня и выше из книги.',
    memorize: 'Подготовленные заклинания 1-го уровня и выше можно заменить другими из книги. После длинного отдыха — любое количество, после короткого — одно.',
    known: 'При повышении уровня этого класса можно заменить одно известное заклинание 1-го уровня и выше.',
    levelUp: 'При повышении уровня этого класса можно заменить одно подготовленное заклинание 1-го уровня и выше.',
    levelUpWithCantrip: 'При повышении уровня этого класса можно заменить один заговор и одно подготовленное заклинание 1-го уровня и выше.',
    arcanum: 'При повышении уровня колдуна можно заменить одно заклинание Таинственного арканума другим того же уровня.',
    cantripRest: 'После длинного отдыха также можно заменить один заговор.',
    cantripLevel: 'При повышении уровня этого класса можно заменить один заговор.'
  },
  es: {
    longRest: 'Tras un descanso largo, puedes cambiar cualquier conjuro preparado de nivel 1 o superior.',
    oneLongRest: 'Tras un descanso largo, puedes cambiar un conjuro preparado de nivel 1 o superior.',
    spellbook: 'Tras un descanso largo, puedes preparar una nueva lista de conjuros de nivel 1 o superior de tu libro.',
    memorize: 'Puedes sustituir conjuros preparados de nivel 1 o superior por otros de tu libro. Tras un descanso largo, puedes cambiar todos los que quieras. Tras uno corto, puedes cambiar uno.',
    known: 'Al subir de nivel en esta clase, puedes cambiar un conjuro conocido de nivel 1 o superior.',
    levelUp: 'Al subir de nivel en esta clase, puedes cambiar un conjuro preparado de nivel 1 o superior.',
    levelUpWithCantrip: 'Al subir de nivel en esta clase, puedes cambiar un truco y un conjuro preparado de nivel 1 o superior.',
    arcanum: 'Al subir un nivel de brujo, puedes cambiar un conjuro de Arcanum místico por otro del mismo nivel.',
    cantripRest: 'También puedes cambiar un truco tras un descanso largo.',
    cantripLevel: 'Puedes cambiar un truco al subir de nivel en esta clase.'
  }
};

export const PreparationHint = (props) => {
  const locale = useDndLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const hint = createMemo(() => {
    const rule = preparationRule(props.character, props.slug, props.level);
    if (!rule) return;

    const text = i18n()[rule];
    if (props.level || props.character.provider !== 'dnd2024' || !props.character.spell_classes[props.slug].cantrips_amount) return text;
    if (rule === 'levelUp') return i18n().levelUpWithCantrip;

    const cantrip = ['wizard', 'artificer'].includes(props.slug) ? i18n().cantripRest : i18n().cantripLevel;
    return `${text} ${cantrip}`;
  });

  return (
    <Show when={hint()}>
      <p class="field-hint">{hint()}</p>
    </Show>
  );
};
