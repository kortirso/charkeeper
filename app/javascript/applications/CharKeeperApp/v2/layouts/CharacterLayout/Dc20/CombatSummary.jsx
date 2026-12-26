import { DisclosureCard } from '../../../components';
import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';
import { Dc20Resources } from './Resources';
import { Dc20DamageCalculator } from './DamageCalculator';
import { Dc20TrainingWarning } from './TrainingWarning';

const TRANSLATION = {
  en: {
    title: 'Attack tips',
    weapon: 'Weapon training',
    weaponText: 'With weapon training, add X damage to one target for X AP. For 1 AP increase melee range by 1 space or ranged reach by 10. For 1 AP force a Might Save against your Save DC. On failure the target is Dazed until the end of its next turn.',
    nonlethal: 'Non-lethal attack',
    nonlethalText: 'Declare a melee weapon or unarmed attack non-lethal. At 0 HP or below, the target falls Unconscious even if immune and is Stable. Another creature can spend 1 AP to wake it at 0 HP on Death’s Door.'
  },
  ru: {
    title: 'Подсказки к атакам',
    weapon: 'Владение оружием',
    weaponText: 'При владении оружием за X ОД добавьте X урона одной цели. За 1 ОД увеличьте дальность ближней атаки на 1 клетку или дальней на 10. За 1 ОД потребуйте спас мощи против вашей СЛ. При провале цель потрясена до конца своего следующего хода.',
    nonlethal: 'Несмертельная атака',
    nonlethalText: 'Объявите рукопашную атаку оружием или безоружным ударом несмертельной. При 0 ОЗ и ниже цель вырублена даже при иммунитете и стабильна. Другое существо может за 1 ОД привести её в сознание при 0 ОЗ на пороге смерти.'
  },
  es: {
    title: 'Consejos de ataque',
    weapon: 'Entrenamiento con armas',
    weaponText: 'Con entrenamiento en armas, suma X de daño a un objetivo por X PA. Por 1 PA añade 1 casilla de alcance cuerpo a cuerpo o 10 a distancia. Por 1 PA exige una salvación de Poder contra tu CD. Si falla, el objetivo queda aturdido hasta el final de su próximo turno.',
    nonlethal: 'Ataque no letal',
    nonlethalText: 'Declara no letal un ataque cuerpo a cuerpo con arma o sin ella. A 0 PV o menos, el objetivo queda inconsciente incluso si es inmune y estable. Otra criatura puede despertarlo por 1 PA con 0 PV al borde de la muerte.'
  }
};

export const Dc20CombatSummary = (props) => {
  const [locale] = useAppLocale();

  const i18n = () => localize(TRANSLATION, locale());

  return (
    <>
      <Dc20Resources {...props} />
      <Dc20TrainingWarning character={props.character} />
      <Dc20DamageCalculator {...props} />
      <DisclosureCard title={i18n().title}>
        <p class="markdown-content"><strong>{i18n().weapon}</strong> · {i18n().weaponText}</p>
        <p class="markdown-content"><strong>{i18n().nonlethal}</strong> · {i18n().nonlethalText}</p>
      </DisclosureCard>
    </>
  );
};
