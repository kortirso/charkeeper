import { createMemo, createSignal, For, Show, batch } from 'solid-js';

import { Button, ConditionCard, Input, SectionHeading, Select } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize } from '../../../helpers';
import { updateCharacterAttributesRequest } from '../../../components/substances/character/api';

const TRANSLATION = {
  en: {
    title: 'Damage impact',
    impacts: {
      immune: 'Immunity',
      resistance: 'Resistance',
      weakness: 'Weakness'
    },
    impact: 'Impact',
    damages: {
      bludge: 'Bludgeoning',
      pierce: 'Piercing',
      slash: 'Slashing',
      acid: 'Acid',
      cold: 'Cold',
      electricity: 'Electricity',
      fire: 'Fire',
      sonic: 'Sonic',
      vitality: 'Vitality',
      void: 'Void',
      force: 'Force',
      spirit: 'Spirit',
      mental: 'Mental',
      poison: 'Poison',
      bleed: 'Bleed',
      precision: 'Precision'
    },
    impactType: 'Damage',
    impactValue: 'Value',
    addEffect: 'Add damage effect',
    effective: 'Effective value',
    add: 'Add',
    cancel: 'Cancel',
    empty: 'No damage modifiers.'
  },
  ru: {
    title: 'Воздействие урона',
    impacts: {
      immune: 'Иммунитет',
      resistance: 'Устойчивость',
      weakness: 'Уязвимость'
    },
    impact: 'Воздействие',
    damages: {
      bludge: 'Дробящий',
      pierce: 'Колющий',
      slash: 'Режущий',
      acid: 'Кислота',
      cold: 'Холод',
      electricity: 'Электричество',
      fire: 'Огонь',
      sonic: 'Звук',
      vitality: 'Жизнь',
      void: 'Пустота',
      force: 'Сила',
      spirit: 'Дух',
      mental: 'Ментальный урон',
      poison: 'Яд',
      bleed: 'Кровотечение',
      precision: 'Точность'
    },
    impactType: 'Урон',
    impactValue: 'Значение',
    addEffect: 'Добавить воздействие',
    effective: 'Итоговое значение',
    add: 'Добавить',
    cancel: 'Отмена',
    empty: 'Нет модификаторов урона.'
  },
  es: {
    title: 'Impacto de daño',
    impacts: {
      immune: 'Inmunidad',
      resistance: 'Resistencia',
      weakness: 'Debilidad'
    },
    impact: 'Impacto',
    damages: {
      bludge: 'Contundente',
      pierce: 'Perforante',
      slash: 'Cortante',
      acid: 'Ácido',
      cold: 'Frio',
      electricity: 'Eléctrico',
      fire: 'Fuego',
      sonic: 'Sónico',
      vitality: 'Vitalidad',
      void: 'Vacío',
      force: 'Fuerza',
      spirit: 'Espíritu',
      mental: 'Mental',
      poison: 'Veneno',
      bleed: 'Sangrado',
      precision: 'Precisión'
    },
    impactType: 'Daño',
    impactValue: 'Valor',
    addEffect: 'Añadir efecto de daño',
    effective: 'Valor efectivo',
    add: 'Añadir',
    cancel: 'Cancelar',
    empty: 'No hay modificadores de daño.'
  }
};

export const Pathfinder2Damages = (props) => {
  const [adding, setAdding] = createSignal(false);
  const [impact, setImpact] = createSignal('resistance');
  const [damageType, setDamageType] = createSignal();
  const [value, setValue] = createSignal(1);
  const [pending, setPending] = createSignal(false);

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const manual = () => props.character.damage_reduction || {};

  const effects = createMemo(() => Object.entries(props.character.total_damage_reduction || {}).flatMap(([type, impacts]) =>
    Object.entries(impacts).map(([kind, total]) => ({
      type,
      kind,
      total,
      value: manual()[kind]?.[type]
    }))
  ));

  const types = createMemo(() => Object.fromEntries(
    Object.entries(i18n().damages).filter(([type]) => !Object.hasOwn(manual()[impact()] || {}, type))
  ));

  const effectName = ({ kind, type }) => `${i18n().impacts[kind] || kind} · ${i18n().damages[type] || type}`;

  const start = () => batch(() => {
    setImpact('resistance');
    setDamageType(undefined);
    setValue(1);
    setAdding(true);
  });

  const update = async (reductions, closeForm = false) => {
    if (pending()) return;

    setPending(true);
    try {
      const result = await updateCharacterAttributesRequest(
        appState.accessToken, 'pathfinder2', props.character.id, { damage_reduction: reductions }
      );
      if (result.character) {
        props.onReplaceCharacter(result.character);
        if (closeForm) setAdding(false);
      }
    } finally {
      setPending(false);
    }
  };

  const selectImpact = (kind) => batch(() => {
    setImpact(kind);
    if (Object.hasOwn(manual()[kind] || {}, damageType())) setDamageType(undefined);
  });

  const change = (kind, type, next, closeForm = false) => update({
    ...manual(),
    [kind]: { ...manual()[kind], [type]: next }
  }, closeForm);

  const remove = (kind, type) => update({
    ...manual(),
    [kind]: Object.fromEntries(Object.entries(manual()[kind]).filter(([key]) => key !== type))
  });

  const add = () => {
    if (damageType()) change(impact(), damageType(), impact() === 'immune' ? 1 : value(), true);
  };

  return (
    <section class="conditions">
      <SectionHeading title={i18n().title} variant="stat">
        <Show when={!adding()}>
          <Button size="small" variant="secondary" disabled={pending()} onClick={start}>{i18n().addEffect}</Button>
        </Show>
      </SectionHeading>
      <Show when={adding()}>
        <div class="inset-panel damage-form">
          <Select label={i18n().impact} options={i18n().impacts} value={impact()} disabled={pending()} onChange={selectImpact} />
          <Select label={i18n().impactType} options={types()} value={damageType()} onChange={setDamageType} disabled={pending()} searchable />
          <Show when={impact() !== 'immune'}>
            <Input type="number" min="1" label={i18n().impactValue} value={value()} disabled={pending()} onInput={(next) => setValue(Math.max(1, Number.parseInt(next, 10) || 1))} />
          </Show>
          <div class="form-actions">
            <Button size="small" variant="ghost" disabled={pending()} onClick={() => setAdding(false)}>{i18n().cancel}</Button>
            <Button size="small" disabled={!damageType() || pending()} onClick={add}>{i18n().add}</Button>
          </div>
        </div>
      </Show>
      <div class="conditions-list damage-list">
        <Show when={effects().length > 0} fallback={<p class="empty-state">{i18n().empty}</p>}>
          <For each={effects()}>
            {(effect) =>
              <ConditionCard
                title={effectName(effect)}
                value={effect.kind === 'immune' ? undefined : (effect.value ?? effect.total)}
                disabled={pending()}
                onChange={effect.value != null && effect.kind !== 'immune'
                  ? (delta) => change(effect.kind, effect.type, Math.max(1, Number(effect.value) + delta))
                  : undefined}
                onRemove={effect.value != null ? () => remove(effect.kind, effect.type) : undefined}
              >
                <Show when={effect.kind !== 'immune' && effect.value != null && Number(effect.value) !== effect.total}>
                  <span class="condition-description">{i18n().effective} · {effect.total}</span>
                </Show>
              </ConditionCard>
            }
          </For>
        </Show>
      </div>
    </section>
  );
};
