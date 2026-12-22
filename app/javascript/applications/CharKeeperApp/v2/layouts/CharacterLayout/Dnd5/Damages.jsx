import { createMemo, createSignal, For, Show, batch } from 'solid-js';

import { Button, ConditionCard, SectionHeading, Select } from '../../../components';
import { localize, translate } from '../../../helpers';
import config from '../../../data/dnd5.json';
import { useDndLocale } from './locale';
import { createDndUpdate } from './update';

const TRANSLATION = {
  en: {
    title: 'Damage impact',
    impacts: {
      vulnerability: 'Vulnerability',
      resistance: 'Resistance',
      immunity: 'Immunity'
    },
    impact: 'Impact',
    damage: 'Damage type',
    addEffect: 'Add damage effect',
    add: 'Add',
    cancel: 'Cancel',
    empty: 'No damage modifiers.'
  },
  ru: {
    title: 'Воздействие урона',
    impacts: {
      vulnerability: 'Уязвимость',
      resistance: 'Сопротивление',
      immunity: 'Иммунитет'
    },
    impact: 'Воздействие',
    damage: 'Тип урона',
    addEffect: 'Добавить воздействие',
    add: 'Добавить',
    cancel: 'Отмена',
    empty: 'Нет модификаторов урона.'
  },
  es: {
    title: 'Impacto del daño',
    impacts: {
      vulnerability: 'Vulnerabilidad',
      resistance: 'Resistencia',
      immunity: 'Inmunidad'
    },
    impact: 'Impacto',
    damage: 'Tipo de daño',
    addEffect: 'Añadir efecto de daño',
    add: 'Añadir',
    cancel: 'Cancelar',
    empty: 'No hay modificadores de daño.'
  }
};

export const DndDamages = (props) => {
  const [adding, setAdding] = createSignal(false);
  const [kind, setKind] = createSignal('resistance');
  const [damage, setDamage] = createSignal();

  const { pending, update } = createDndUpdate(props);
  const currentLocale = useDndLocale();
  const i18n = createMemo(() => localize(TRANSLATION, currentLocale()));

  const damages = createMemo(() => translate(config.damages, currentLocale(), true));

  const selected = (key) => (props.character.resistances?.[key] || []).filter(Boolean);
  const effects = createMemo(() => Object.keys(i18n().impacts).flatMap((key) =>
    selected(key).map((type) => ({ key, type }))
  ));
  const available = createMemo(() => Object.fromEntries(
    Object.entries(damages()).filter(([type]) => !selected(kind()).includes(type))
  ));

  const start = () => batch(() => {
    setKind('resistance');
    setDamage(undefined);
    setAdding(true);
  });

  const add = () => update({ [kind()]: [...selected(kind()), damage()] }, () => setAdding(false));
  const remove = (key, type) => update({ [key]: selected(key).filter((value) => value !== type) });

  const setImpact = (value) => batch(() => {
    setKind(value);
    if (selected(value).includes(damage())) setDamage(undefined);
  })

  return (
    <section class="conditions">
      <SectionHeading title={i18n().title} variant="stat">
        <Show when={!adding()}>
          <Button size="small" variant="secondary" disabled={pending()} onClick={start}>{i18n().addEffect}</Button>
        </Show>
      </SectionHeading>
      <Show when={adding()}>
        <div class="inset-panel damage-form">
          <Select label={i18n().impact} options={i18n().impacts} value={kind()} disabled={pending()} onChange={setImpact} />
          <Select searchable label={i18n().damage} options={available()} value={damage()} disabled={pending()} onChange={setDamage} />
          <div class="form-actions">
            <Button size="small" variant="ghost" disabled={pending()} onClick={() => setAdding(false)}>{i18n().cancel}</Button>
            <Button size="small" disabled={pending() || !available()[damage()]} onClick={add}>{i18n().add}</Button>
          </div>
        </div>
      </Show>
      <div class="conditions-list damage-list">
        <Show when={effects().length} fallback={<p class="empty-state">{i18n().empty}</p>}>
          <For each={effects()}>
            {({ key, type }) =>
              <ConditionCard
                title={`${i18n().impacts[key]} · ${damages()[type] || type}`}
                disabled={pending()}
                onRemove={() => remove(key, type)}
              />
            }
          </For>
        </Show>
      </div>
    </section>
  );
};
