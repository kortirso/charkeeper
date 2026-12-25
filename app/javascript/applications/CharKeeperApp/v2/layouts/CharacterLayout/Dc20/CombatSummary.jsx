import { For } from 'solid-js';

import { DisclosureCard } from '../../../components';
import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';
import config from '../../../data/dc20.json';
import { Dc20Resources } from './Resources';
import { Dc20DamageCalculator } from './DamageCalculator';
import { Dc20TrainingWarning } from './TrainingWarning';

const TRANSLATION = {
  en: {
    wildMagic: 'Wild Magic · d20',
    title: 'Actions and reactions',
    maneuver: 'Maneuver',
    maneuverText: 'Spend the listed AP and SP for a known maneuver. Choose enhancements before rolling. Each can be used once per action unless repeatable. Replace AP on martial enhancements with SP one for one unless prohibited. All SP count toward your limit. Double the enhancement cost to affect all targets.',
    weapon: 'Weapon training',
    weaponText: 'With weapon training, add X damage to one target for X AP. For 1 AP increase melee range by 1 space or ranged reach by 10. For 1 AP force a Might Save against your Save DC. On failure the target is Dazed until the end of its next turn.',
    sustain: 'Sustain · 1 AP',
    sustainText: 'Pay at the start of your turn to sustain an effect until your next turn. You may end it for free. Being Dazed stops all sustained effects and prevents sustaining. Outside combat sustain one effect for free.',
    sneak: 'Sneak · 1 AP',
    sneakText: 'Roll Stealth against each enemy’s Passive Awareness. On success they cannot hear you until you attack, make a sound louder than a whisper or they succeed on Search. If they cannot see you either, they do not know your location.',
    conceal: 'Conceal Object · 1 AP',
    concealText: 'Hide an object on yourself or nearby. Roll Stealth against the Passive Awareness of each observer who can see you. Success conceals it from that observer.',
    grapple: 'Grapple · 1 AP',
    grappleText: 'With a free hand, contest Athletics against a target’s Might or Agility Save within 1 space. The target chooses the save. On success you grapple it. Moving with the target costs 2 spaces per space moved.',
    combo: 'Combo Action · 1 AP',
    comboText: 'React within 2 spaces of the initiator or a target if you know the action. Add +2 to the check and Save DC this turn. You may contribute SP to a martial effect or MP to a magical effect. Contributing one or more points raises that limit by 1. The initiator spends them.',
    duel: 'Spell Duel',
    duelText: 'With spell focus training, react to a visible magical effect within 10 spaces. Pay its base AP and at least 1 MP within your limit. Contest your Spell Check against the caster’s roll. Both add twice their own MP spent. Winning cancels the effect and allows true damage up to the total MP spent. At +5 the caster is Exposed, at +10 also Dazed until their next turn. A tie cancels the effect and both roll Wild Magic for 1 round. All costs remain paid.',
    nonlethal: 'Non-lethal attack',
    nonlethalText: 'Declare a melee weapon or unarmed attack non-lethal. At 0 HP or below, the target falls Unconscious even if immune and is Stable. Another creature can spend 1 AP to wake it at 0 HP on Death’s Door.',
    jump: 'Jump and fall',
    jumpText: 'Jump up to {long} spaces horizontally or {high} vertically. Each space up costs 2 movement. Falling deals 1 bludgeoning damage per space fallen. Reduce the total by up to {agi} for a controlled fall. If you take damage, fall Prone.',
    climb: 'Climb',
    climbText: 'Keep a hand free or fall. Without a climb speed, movement costs double. Roll Athletics against the GM’s DC unless using a ladder, knotted rope or wall with handholds. Failure means falling. With a climb speed, checks normally succeed automatically.'
  },
  ru: {
    wildMagic: 'Дикая магия · к20',
    title: 'Действия и реакции',
    maneuver: 'Приём',
    maneuverText: 'Заплатите указанные ОД и ОВ за известный приём. Выберите улучшения до броска. Каждое применяется один раз за действие, если не допускает повторений. В боевых улучшениях можно заменить ОД на ОВ один к одному, если это не запрещено. Все ОВ учитываются в пределе траты. Для воздействия на все цели удвойте цену улучшения.',
    weapon: 'Владение оружием',
    weaponText: 'При владении оружием за X ОД добавьте X урона одной цели. За 1 ОД увеличьте дальность ближней атаки на 1 клетку или дальней на 10. За 1 ОД потребуйте спас мощи против вашей СЛ. При провале цель потрясена до конца своего следующего хода.',
    sustain: 'Поддержание · 1 ОД',
    sustainText: 'В начале хода поддержите эффект до начала следующего хода. Прекратить его можно бесплатно. Состояние «Потрясён» прерывает все поддерживаемые эффекты и запрещает поддержание. Вне боя можно бесплатно поддерживать один эффект.',
    sneak: 'Красться · 1 ОД',
    sneakText: 'Проверьте скрытность против пассивной внимательности каждого врага. При успехе он не слышит вас до вашей атаки, звука громче шёпота или его успешного поиска. Если он также не видит вас, то не знает, где вы.',
    conceal: 'Спрятать предмет · 1 ОД',
    concealText: 'Спрячьте предмет при себе или поблизости. Проверьте скрытность против пассивной внимательности каждого, кто вас видит. При успехе этот наблюдатель не заметит предмет.',
    grapple: 'Захват · 1 ОД',
    grappleText: 'Свободной рукой захватите цель в пределах 1 клетки. Состязайтесь в атлетике против спаса мощи или ловкости на её выбор. При успехе цель в захвате. Перемещение вместе с целью стоит 2 клетки движения за каждую клетку пути.',
    combo: 'Совместное действие · 1 ОД',
    comboText: 'Если знаете действие, в пределах 2 клеток от инициатора или цели реакцией добавьте +2 к проверке и СЛ спаса в этот ход. Можно передать ОВ для боевого эффекта или ОМ для магического. Передача хотя бы одного очка повышает соответствующий предел на 1. Расходом распоряжается инициатор.',
    duel: 'Магическая дуэль',
    duelText: 'Владея фокусами, ответьте реакцией на видимый магический эффект в пределах 10 клеток. Потратьте его базовую цену в ОД и хотя бы 1 ОМ в пределах лимита. Сравните проверку заклинания с броском заклинателя. Каждый прибавляет удвоенные потраченные им ОМ. При победе отмените эффект и нанесите истинный урон до суммы потраченных ОМ. При перевесе на 5 заклинатель раскрыт, на 10 ещё и потрясён до начала своего следующего хода. При ничьей эффект отменяется, оба бросают дикую магию на 1 раунд. Затраты сохраняются.',
    nonlethal: 'Несмертельная атака',
    nonlethalText: 'Объявите рукопашную атаку оружием или безоружным ударом несмертельной. При 0 ОЗ и ниже цель вырублена даже при иммунитете и стабильна. Другое существо может за 1 ОД привести её в сознание при 0 ОЗ на пороге смерти.',
    jump: 'Прыжки и падение',
    jumpText: 'Прыжок в длину до {long} кл., в высоту до {high} кл. Подъём на 1 клетку стоит 2 клетки движения. Падение наносит 1 дробящего урона за клетку. При контролируемом падении уменьшите урон на величину до {agi}. Если получили урон, упадите ничком.',
    climb: 'Лазание',
    climbText: 'Оставьте руку свободной, иначе упадёте. Без скорости лазания движение стоит вдвое дороже. Выполните проверку атлетики со СЛ ведущего, кроме подъёма по лестнице, верёвке с узлами или стене с зацепами. При провале вы падаете. Со скоростью лазания проверка обычно успешна автоматически.'
  },
  es: {
    wildMagic: 'Magia salvaje · d20',
    title: 'Acciones y reacciones',
    maneuver: 'Maniobra',
    maneuverText: 'Paga los PA y PE de una maniobra conocida. Elige las mejoras antes de tirar. Cada una se usa una vez por acción salvo que sea repetible. En mejoras marciales puedes sustituir PA por PE uno a uno salvo excepción. Todos los PE cuentan para el límite. Duplica el coste de la mejora para afectar a todos los objetivos.',
    weapon: 'Entrenamiento con armas',
    weaponText: 'Con entrenamiento en armas, suma X de daño a un objetivo por X PA. Por 1 PA añade 1 casilla de alcance cuerpo a cuerpo o 10 a distancia. Por 1 PA exige una salvación de Poder contra tu CD. Si falla, el objetivo queda aturdido hasta el final de su próximo turno.',
    sustain: 'Mantener · 1 PA',
    sustainText: 'Paga al inicio de tu turno para mantener un efecto hasta tu próximo turno. Puedes terminarlo gratis. El aturdimiento interrumpe e impide el mantenimiento. Fuera de combate mantén un solo efecto gratis.',
    sneak: 'Sigilo · 1 PA',
    sneakText: 'Tira Sigilo contra la Percepción pasiva de cada enemigo. Si tienes éxito, no te oye hasta que ataques, hagas más ruido que un susurro o te encuentre al buscar. Si tampoco te ve, desconoce tu posición.',
    conceal: 'Ocultar objeto · 1 PA',
    concealText: 'Esconde un objeto en tu persona o cerca. Tira Sigilo contra la Percepción pasiva de cada observador que te vea. Si tienes éxito, no detecta el objeto.',
    grapple: 'Agarrar · 1 PA',
    grappleText: 'Con una mano libre, enfrenta Atletismo a una salvación de Poder o Agilidad a elección del objetivo a 1 casilla. Si ganas, lo agarras. Moverte con él cuesta 2 casillas por cada casilla recorrida.',
    combo: 'Acción combinada · 1 PA',
    comboText: 'Si conoces la acción y estás a 2 casillas del iniciador o de un objetivo, reacciona para sumar +2 a la prueba y la CD este turno. Puedes aportar PE para un efecto marcial o PM para uno mágico. Aportar uno o más puntos eleva el límite en 1. El iniciador decide cómo gastarlos.',
    duel: 'Duelo de conjuros',
    duelText: 'Si dominas los focos, reacciona ante un efecto mágico visible a 10 casillas. Paga sus PA básicos y al menos 1 PM sin superar tu límite. Enfrenta tu prueba de conjuro a la tirada del lanzador. Cada uno suma el doble de sus PM gastados. Si ganas, anula el efecto y puedes infligir daño verdadero hasta el total de PM gastados. Con +5 el lanzador queda expuesto y con +10 también aturdido hasta su próximo turno. En empate se anula y ambos tiran magia salvaje por 1 ronda. Se pagan todos los costes.',
    nonlethal: 'Ataque no letal',
    nonlethalText: 'Declara no letal un ataque cuerpo a cuerpo con arma o sin ella. A 0 PV o menos, el objetivo queda inconsciente incluso si es inmune y estable. Otra criatura puede despertarlo por 1 PA con 0 PV al borde de la muerte.',
    jump: 'Salto y caída',
    jumpText: 'Salta hasta {long} casillas en horizontal o {high} en vertical. Subir 1 cuesta 2 de movimiento. Una caída inflige 1 de daño contundente por casilla. En una caída controlada reduce el total hasta en {agi}. Si sufres daño, caes derribado.',
    climb: 'Trepar',
    climbText: 'Mantén una mano libre o caerás. Sin velocidad de trepa el movimiento cuesta el doble. Tira Atletismo contra la CD del director salvo en escaleras, cuerdas con nudos o paredes con asideros. Si fallas, caes. Con velocidad de trepa normalmente tienes éxito automático.'
  }
};

const ACTIONS = ['maneuver', 'weapon', 'sustain', 'sneak', 'conceal', 'grapple', 'combo', 'duel', 'nonlethal', 'jump', 'climb'];

export const Dc20CombatSummary = (props) => {
  const [locale] = useAppLocale();
  const i18n = () => localize(TRANSLATION, locale());
  const surgePower = () => props.character.modified_abilities.prime + props.character.combat_mastery;
  const description = (key) => {
    const text = i18n()[`${key}Text`];
    if (key !== 'jump') return text;

    const distance = props.character.jump;
    return text.replace('{long}', distance)
      .replace('{high}', Math.floor(distance / 2))
      .replace('{agi}', Math.max(0, props.character.modified_abilities.agi));
  };

  return (
    <>
      <Dc20Resources {...props} />
      <Dc20TrainingWarning character={props.character} />
      <Dc20DamageCalculator {...props} />
      <DisclosureCard title={i18n().title}>
        <For each={ACTIONS}>
          {(key) =>
            <details class="dc20-option-group">
              <summary>{i18n()[key]}</summary>
              <p class="dc20-option-group-content">{description(key)}</p>
            </details>
          }
        </For>
        <details class="dc20-option-group">
          <summary>{i18n().wildMagic}</summary>
          <ol class="dc20-option-group-content">
            <For each={config.wild_magic}>
              {(outcome, index) =>
                <li>
                  <strong>{index() + 1}.</strong> {localize(outcome, locale()).replace('{power}', surgePower())}
                </li>
              }
            </For>
          </ol>
        </details>
      </DisclosureCard>
    </>
  );
};
