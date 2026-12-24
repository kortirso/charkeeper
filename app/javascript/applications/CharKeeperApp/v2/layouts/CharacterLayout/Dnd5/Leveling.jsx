import { createMemo, createResource, createSignal, For, Show, batch } from 'solid-js';

import { Button, Select } from '../../../components';
import { DndTalents } from '../../../layouts';
import { useAppState } from '../../../context';
import { localize, translate } from '../../../helpers';
import config from '../../../data/dnd5.json';
import modernConfig from '../../../data/dnd2024.json';
import { fetchHomebrewsRequest } from '../../CharactersLayout/api';
import { useDndLocale } from './locale';
import { createDndUpdate } from './update';

const TRANSLATION = {
  en: {
    level: 'Current level',
    advance: 'Advance to level',
    confirm: 'Confirm level',
    characterClass: 'Class to advance',
    subclass: 'Subclass',
    saveSubclass: 'Save subclass',
    hp: 'Maximum HP gained',
    fixed: 'Fixed',
    dieRoll: 'Roll',
    hpHint: 'Choose the fixed increase or enter the result of your Hit Die roll. Constitution is included (minimum 1 HP).',
    increase: (fixed, roll) => `Manually increase your hit point maximum by ${fixed} or roll ${roll} (minimum 1).`,
    roll: 'Roll your class Hit Die, add your Constitution modifier and manually increase your hit point maximum by the result (minimum 1).',
    spells: 'Review your spells.'
  },
  ru: {
    level: 'Текущий уровень',
    advance: 'Повысить уровень до',
    confirm: 'Подтвердить уровень',
    characterClass: 'В каком классе повысить уровень',
    subclass: 'Подкласс',
    saveSubclass: 'Сохранить подкласс',
    hp: 'Прирост максимума здоровья',
    fixed: 'Фиксировано',
    dieRoll: 'Бросок',
    hpHint: 'Выберите фиксированный прирост или результат броска кости хитов. Модификатор Телосложения уже учтён (минимум 1 хит).',
    increase: (fixed, roll) => `Вручную увеличьте максимум здоровья на ${fixed} или на результат броска ${roll} (минимум 1).`,
    roll: 'Бросьте Кость Хитов класса, добавьте модификатор Телосложения и вручную увеличьте максимум здоровья на результат (минимум 1).',
    spells: 'Проверьте заклинания.'
  },
  es: {
    level: 'Nivel actual',
    advance: 'Subir al nivel',
    confirm: 'Confirmar nivel',
    characterClass: 'Clase que sube de nivel',
    subclass: 'Subclase',
    saveSubclass: 'Guardar subclase',
    hp: 'Aumento de PG máximos',
    fixed: 'Fijo',
    dieRoll: 'Tirada',
    hpHint: 'Elige el aumento fijo o el resultado del dado de golpe. Se incluye el modificador de Constitución (mínimo 1 PG).',
    increase: (fixed, roll) => `Aumenta manualmente tus puntos de golpe máximos en ${fixed} o tira ${roll} y suma el resultado (mínimo 1).`,
    roll: 'Tira el dado de golpe de tu clase, añade el modificador de Constitución y aumenta manualmente tus puntos de golpe máximos en el resultado (mínimo 1).',
    spells: 'Revisa tus conjuros.'
  }
};

export const DndLeveling = (props) => {
  const [selected, setSelected] = createSignal();
  const [hp, setHp] = createSignal('fixed');
  const [confirm, setConfirm] = createSignal(false);
  const [advancedClass, setAdvancedClass] = createSignal();
  const [learning, setLearning] = createSignal(false);

  const [appState] = useAppState();
  const currentLocale = useDndLocale();
  const { update, pending } = createDndUpdate(props);

  const busy = () => pending() || learning();
  const character = () => props.character;
  const modern = () => character().provider === 'dnd2024';
  const [homebrews] = createResource(modern, async () => (await fetchHomebrewsRequest(appState.accessToken)).dnd2024);

  const i18n = createMemo(() => localize(TRANSLATION, currentLocale()));

  const classes = createMemo(() => modern() ? { ...modernConfig.classes, ...homebrews()?.classes } : config.classes);
  const classNames = createMemo(() => translate(classes(), currentLocale(), true));
  const classOptions = createMemo(() => Object.fromEntries(Object.entries(classNames())
    .map(([slug, name]) => [slug, `${name} · ${character().classes[slug] || 0} → ${(character().classes[slug] || 0) + 1}`])
  ));

  const subclasses = (slug) => translate({
    ...classes()[slug]?.subclasses,
    ...homebrews()?.subclasses?.[slug]
  }, currentLocale(), true);

  const hintClass = () => selected() || advancedClass();
  const hitDie = () => Number(config.hitDice[hintClass()] || classes()[hintClass()]?.hit_dice);
  const fixedRoll = () => Math.floor(hitDie() / 2) + 1;
  const gain = (roll) => Math.max(1, roll + character().modifiers.con);
  const hpGain = () => gain(hp() === 'fixed' ? fixedRoll() : Number(hp()));
  const hpOptions = createMemo(() => {
    const options = { fixed: `${i18n().fixed} +${gain(fixedRoll())}` };
    for (let roll = 1; roll <= hitDie(); roll++) {
      options[`+${roll}`] = `${i18n().dieRoll} ${roll} → +${gain(roll)}`;
    }
    return options;
  });

  const healthHint = createMemo(() => {
    const die = hitDie();
    if (!die) return i18n().roll;

    const modifier = character().modifiers.con;
    const bonus = modifier < 0 ? ` − ${Math.abs(modifier)}` : ` + ${modifier}`;
    const base = fixedRoll();
    const fixed = gain(base);
    return i18n().increase(`${fixed} (${base}${bonus})`, `1d${die}${bonus}`);
  });

  const chooseClass = (slug) => batch(() => {
    setSelected(slug);
    setHp('fixed');
    setConfirm(false);
  });

  const changeHp = (value) => batch(() => {
    setHp(value);
    setConfirm(false);
  });

  const levelUp = () => {
    if (!confirm()) return setConfirm(true);

    const slug = selected();
    const classes = { ...character().classes, [slug]: (character().classes[slug] || 0) + 1 };
    const payload = modern()
      ? { classes, health: { temp: 0, ...character().health, max: Number(character().health.max) + hpGain() } }
      : { classes, subclasses: { ...character().subclasses, [slug]: character().subclasses[slug] || null } };

    update(payload, (updated) => { // eslint-disable-line solid/reactivity
      setAdvancedClass(slug);
      chooseClass(undefined);
      props.onCharacterUpdated?.(updated);
    });
  };

  const saveSubclass = (slug, value) => update({
    subclasses: { ...character().subclasses, [slug]: value }
  }, props.onCharacterUpdated);

  return (
    <div class="leveling-form">
      <div class="dnd-level-summary">
        <div><span>{i18n().level}</span><strong>{character().level}</strong></div>
        <For each={Object.keys(character().classes)}>
          {(slug) =>
            <div>
              <span>{classNames()[slug] || slug}</span>
              <strong>{character().classes[slug]}</strong>
              <Show when={character().subclasses[slug]}>
                {(subclass) => <small>{subclasses(slug)[subclass()] || subclass()}</small>}
              </Show>
            </div>
          }
        </For>
      </div>
      <div class="dnd-level-advance">
        <Show when={character().level < 20}>
          <Select searchable label={i18n().characterClass} options={classOptions()} value={selected()} disabled={busy()} onChange={chooseClass} />
        </Show>
        <Show when={modern() && selected() && hitDie() > 0}>
          <Select
            label={`${i18n().hp} · 1d${hitDie()}`}
            options={hpOptions()}
            value={hp()}
            disabled={busy()}
            onChange={changeHp}
          />
        </Show>
        <Show when={hintClass()}>
          <p class="leveling-warning" aria-live="polite">
            <Show when={!selected()}><strong>{classNames()[advancedClass()]} · </strong></Show>
            {modern() ? (selected() && i18n().hpHint) : healthHint()} {i18n().spells}
          </p>
        </Show>
        <Show when={character().level < 20}>
          <Button disabled={!selected() || (modern() && !hitDie()) || busy()} onClick={levelUp}>
            {confirm() ? i18n().confirm : i18n().advance} {character().level + 1}
          </Button>
        </Show>
      </div>
      <For each={Object.keys(character().classes)}>
        {(slug) => {
          const [subclass, setSubclass] = createSignal();
          const choices = createMemo(() => subclasses(slug));

          return (
            <Show when={!character().subclasses[slug] && Object.keys(choices()).length}>
              <div class="leveling-dependent-fields">
                <Select
                  label={`${i18n().subclass} · ${classNames()[slug]}`}
                  options={choices()}
                  value={subclass()}
                  disabled={busy()}
                  onChange={setSubclass}
                />
                <Button variant="secondary" disabled={!subclass() || busy()} onClick={() => saveSubclass(slug, subclass())}>
                  {i18n().saveSubclass}
                </Button>
              </div>
            </Show>
          );
        }}
      </For>
      <Show when={modern()}>
        <DndTalents character={character()} pending={busy()} onPending={setLearning} onReloadCharacter={props.onReloadCharacter} />
      </Show>
    </div>
  );
};
