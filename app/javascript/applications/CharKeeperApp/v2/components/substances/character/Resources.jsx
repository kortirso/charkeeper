import { createSignal, For, Show, Switch, Match, batch } from 'solid-js';

import { Edit } from '../../../assets';
import { Button, createSheet, Input, SectionHeading, Select } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse } from '../../../helpers';
import {
  createCharacterCustomResourceRequest, updateCharacterResourceRequest, removeCharacterCustomResourceRequest
} from '../../../components/substances/character/api';

const TRANSLATION = {
  en: {
    amount: 'Health change amount',
    damage: 'Damage',
    decrease: 'Decrease',
    heal: 'Heal',
    health: 'Health',
    maximum: 'Maximum health',
    save: 'Save',
    increase: 'Increase',
    resources: 'Resources',
    temporaryHealth: 'Temporary health',
    addResource: 'Add resource',
    name: 'Resource name',
    maxValue: 'Max value',
    kind: 'Kind',
    cancel: 'Cancel',
    add: 'Add',
    kinds: {
      simple: 'Simple',
      bar: 'With bar',
      slots: 'With slots',
      binary: 'Toggle'
    }
  },
  ru: {
    amount: 'Величина изменения здоровья',
    damage: 'Урон',
    decrease: 'Уменьшить',
    heal: 'Лечение',
    health: 'Здоровье',
    maximum: 'Максимум здоровья',
    save: 'Сохранить',
    increase: 'Увеличить',
    resources: 'Ресурсы',
    temporaryHealth: 'Временное здоровье',
    addResource: 'Добавить ресурс',
    name: 'Название ресурса',
    maxValue: 'Макс значение',
    kind: 'Тип',
    cancel: 'Отмена',
    add: 'Добавить',
    kinds: {
      simple: 'Простой',
      bar: 'С полосой',
      slots: 'Со слотами',
      binary: 'Переключатель'
    }
  },
  es: {
    amount: 'Cantidad de cambio de salud',
    damage: 'Daño',
    decrease: 'Reducir',
    heal: 'Curación',
    health: 'Salud',
    maximum: 'Salud máxima',
    save: 'Guardar',
    increase: 'Aumentar',
    resources: 'Recursos',
    temporaryHealth: 'Salud temporal',
    addResource: 'Añadir recurso',
    name: 'Nombre del recurso',
    maxValue: 'Valor máximo',
    kind: 'Amable',
    cancel: 'Cancelar',
    add: 'Añadir',
    kinds: {
      simple: 'Simple',
      bar: 'Con barra',
      slots: 'Con ranuras',
      binary: 'Alternar'
    }
  }
};

const present = (value) => value !== undefined && value !== null;

const progress = (value, maximum) => {
  const currentValue = Number(value);
  const maximumValue = Number(maximum);
  if (!Number.isFinite(currentValue) || !Number.isFinite(maximumValue) || maximumValue <= 0) return 0;

  return Math.min(100, Math.max(0, (currentValue / maximumValue) * 100));
};

export const CharacterResourceBar = (props) => (
  <article class="character-resource" classList={{ interactive: Boolean(props.controls || props.onDecrease || props.onIncrease) }}>
    <div class="character-resource-heading">
      <span class="character-resource-heading-title">{props.label}</span>
      <span class="character-resource-heading-value">
        {props.value ?? '—'}
        <Show when={present(props.maximum)}> / {props.maximum}</Show>
        <Show when={props.onRemove}>
          <button class="remove-resource-button" type="button" aria-label="Close" onClick={() => props.onRemove()}>
            <span aria-hidden="true">×</span>
          </button>
        </Show>
      </span>
    </div>
    <Show when={props.hint}><small>{props.hint}</small></Show>
    <Show when={present(props.maximum) && props.track !== false}>
      <div class="character-resource-track" aria-hidden="true">
        <span
          classList={{ danger: props.tone === 'danger', warning: props.tone === 'warning' }}
          style={{ width: `${progress(props.value, props.maximum)}%` }}
        />
      </div>
    </Show>
    <Show when={present(props.temporary)}>
      <small>{props.temporaryLabel}: {props.temporary}</small>
    </Show>
    <Show when={props.controls || props.onDecrease || props.onIncrease}>
      <div class="character-resource-controls">
        <button class="character-resource-control" type="button" disabled={!props.onDecrease} aria-label={`${props.decreaseLabel}: ${props.label}`} onClick={() => props.onDecrease?.()}>−</button>
        <button class="character-resource-control" type="button" disabled={!props.onIncrease} aria-label={`${props.increaseLabel}: ${props.label}`} onClick={() => props.onIncrease?.()}>+</button>
      </div>
    </Show>
  </article>
);

export const CharacterResourceSlots = (props) => (
  <article
    class="character-resource character-resource-slots-card"
    classList={{ compact: props.compact }}
  >
    <Show when={!props.compact}>
      <div class="character-resource-heading">
        <span class="character-resource-heading-title">{props.label}</span>
        <span class="character-resource-heading-value">
          {props.value ?? 0} / {props.maximum ?? 0}
          <Show when={props.onRemove}>
            <button class="remove-resource-button" type="button" aria-label="Close" onClick={() => props.onRemove()}>
              <span aria-hidden="true">×</span>
            </button>
          </Show>
        </span>
      </div>
    </Show>
    <div class="character-resource-slots">
      <For each={Array.from({ length: (Number(props.maximum) || 0) + (Number(props.disabled) || 0) })}>
        {(_, index) => {
          const disabled = () => index() >= Number(props.maximum || 0);
          const active = () => index() < Number(props.value || 0);
          const increaseDisabled = () => !active() && props.canIncrease === false;

          return (
            <button
              type="button"
              classList={{ active: active(), disabled: disabled() || increaseDisabled() }}
              disabled={disabled() || increaseDisabled() || !props.onChange}
              aria-label={`${props.label}: ${index() + 1}`}
              aria-pressed={active()}
              onClick={() => props.onChange?.(active() && index() + 1 === Number(props.value || 0) ? index() : index() + 1)}
            />
          );
        }}
      </For>
    </div>
  </article>
);

export const CharacterToggleResource = (props) => (
  <article class="character-resource character-toggle-resource">
    <div class="character-resource-heading">
      <span class="character-resource-heading-title">{props.label}</span>
      <span class="character-resource-heading-value">
        <button
          type="button"
          class="character-resource-toggle"
          classList={{ active: props.active }}
          aria-pressed={props.active}
          onClick={() => props.onToggle?.(!props.active)}
        />
        <Show when={props.onRemove}>
          <button class="remove-resource-button" type="button" aria-label="Close" onClick={() => props.onRemove()}>
            <span aria-hidden="true">×</span>
          </button>
        </Show>
      </span>
    </div>
    {props.children}
  </article>
);

export const CharacterDieResource = (props) => (
  <CharacterToggleResource {...props}>
    <div class="character-die-resource-buttons">
      <button
        type="button"
        class="character-resource-control"
        disabled={Number(props.die) <= Number(props.minimum)}
        aria-label={props.decreaseLabel}
        onClick={() => props.onChangeDie?.(Number(props.die) - Number(props.step || 2))}
      >−</button>
      <p>
        d{props.die}
      </p>
      <button
        type="button"
        class="character-resource-control"
        disabled={Number(props.die) >= Number(props.maximum)}
        aria-label={props.increaseLabel}
        onClick={() => props.onChangeDie?.(Number(props.die) + Number(props.step || 2))}
      >+</button>
    </div>
  </CharacterToggleResource>
);

const MaximumHealth = (props) => {
  const [maximum, setMaximum] = createSignal('');
  const [pending, setPending] = createSignal(false);

  const { Sheet, openSheet, closeSheet } = createSheet();

  const edit = () => {
    setMaximum(String(props.maximum));
    openSheet();
  };

  const save = async (event) => {
    event.preventDefault();
    if (pending()) return;

    setPending(true);
    try {
      await props.onSave(Number(maximum()), closeSheet);
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <button
        type="button"
        class="character-stat-settings"
        aria-label={props.labels.maximum}
        title={props.labels.maximum}
        aria-haspopup="dialog"
        onClick={edit}
      ><Edit size={18} /></button>
      <Sheet title={props.labels.maximum}>
        <form class="leveling-form" onSubmit={save}>
          <Input type="number" inputmode="numeric" label={props.labels.maximum} min={props.minimum} required value={maximum()} onInput={setMaximum} />
          <Button type="submit" disabled={pending() || !maximum() || Number(maximum()) === props.maximum}>{props.labels.save}</Button>
        </form>
      </Sheet>
    </>
  );
};

export const CharacterHealth = (props) => {
  const [amount, setAmount] = createSignal(1);

  const [locale] = useAppLocale();  

  const i18n = () => localize(TRANSLATION, locale());

  const label = () => props.label || i18n().health;
  const value = () => Math.max(1, Number(amount()) || 1);

  return (
    <section class="character-health-panel">
      <div class="character-health-layout">
        <div class="character-health-summary">
          <SectionHeading title={props.status ? `${label()} (${props.status})` : label()}>
            <div class="character-health-rest">
              {props.action}
              <Show when={props.onMaximumChange}>
                <MaximumHealth labels={i18n()} maximum={props.maximum} minimum={props.minimum ?? 0} onSave={props.onMaximumChange} />
              </Show>
            </div>
          </SectionHeading>
          <div class="character-health-value">
            <strong>{props.value ?? '—'}</strong>
            <span>/ {props.maximum ?? '—'}</span>
          </div>
          <div class="character-health-track" aria-hidden="true">
            <span style={{ width: `${progress(props.value, props.maximum)}%` }} />
          </div>
          <Show when={present(props.temporary)}>
            <div class="character-temporary-health">
              <span>{props.temporaryLabel || i18n().temporaryHealth}</span>
              <div>
                <button
                  type="button"
                  disabled={!props.onTemporaryDecrease}
                  aria-label={`${i18n().decrease}: ${props.temporaryLabel || i18n().temporaryHealth}`}
                  onClick={() => props.onTemporaryDecrease?.()}
                >−</button>
                <strong>{props.temporary}</strong>
                <button
                  type="button"
                  disabled={!props.onTemporaryIncrease}
                  aria-label={`${i18n().increase}: ${props.temporaryLabel || i18n().temporaryHealth}`}
                  onClick={() => props.onTemporaryIncrease?.()}
                >+</button>
              </div>
            </div>
          </Show>
        </div>
        <Show when={props.onDamage || props.onHeal}>
          <div class="character-health-actions">
            <Button size="small" variant="danger" disabled={!props.onDamage} onClick={() => props.onDamage?.(value())}>
              {props.damageLabel || i18n().damage}
            </Button>
            <Input
              type="number"
              inputmode="numeric"
              min="1"
              value={amount()}
              aria-label={props.amountLabel || i18n().amount}
              onInput={(nextValue) => setAmount(nextValue)}
            />
            <Button size="small" disabled={!props.onHeal} onClick={() => props.onHeal?.(value())}>
              {i18n().heal}
            </Button>
          </div>
        </Show>
      </div>
    </section>
  );
};

export const CharacterResourceSection = (props) => {
  const [adding, setAdding] = createSignal(false);
  const [pending, setPending] = createSignal(false);
  const [name, setName] = createSignal('');
  const [value, setValue] = createSignal(1);
  const [kind, setKind] = createSignal('simple')

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = () => localize(TRANSLATION, locale());

  const start = () => batch(() => {
    setName('');
    setValue(1);
    setKind('simple');
    setAdding(true);
  });

  const add = async () => {
    if (pending()) return;

    setPending(true);
    const payload = { name: name(), max_value: value(), kind: kind() };
    try {
      const result = await createCharacterCustomResourceRequest(appState.accessToken, props.character.id, { resource: payload });
      performResponse(
        result,
        function() { // eslint-disable-line solid/reactivity
          setAdding(false);
          props.onReplaceCharacter({
            ...props.character,
            resources: [...(props.character.resources || []), result.custom_resource]
          });
        }
      );
    } finally {
      setPending(false);
    }
  };

  const changeResourceValue = async (resource, value) => {
    if (pending()) return;

    setPending(true);
    try {
      const result = await updateCharacterResourceRequest(
        appState.accessToken, props.character.id, resource.id, { value: value }
      );
      performResponse(
        result,
        function() { // eslint-disable-line solid/reactivity
          props.onReplaceCharacter({
            ...props.character,
            resources: props.character.resources.map((item) => {
              if (item.id !== resource.id) return item;

              return { ...item, value: value }
            })
          });
        }
      );
    } finally {
      setPending(false);
    }
  };

  const removeResource = async (resource) => {
    if (pending()) return;

    setPending(true);
    try {
      const result = await removeCharacterCustomResourceRequest(
        appState.accessToken, props.character.id, resource.custom_resources_id
      );
      performResponse(
        result,
        function() { // eslint-disable-line solid/reactivity
          props.onReplaceCharacter({
            ...props.character,
            resources: props.character.resources.filter((item) => item.id !== resource.id)
          });
        }
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <section class="character-resource-section">
      <SectionHeading title={props.label || i18n().resources}>
        <div class="flex gap-2">
          {props.action}
          <Show when={!adding()}>
            <Button size="small" variant="secondary" disabled={pending()} onClick={start}>{i18n().addResource}</Button>
          </Show>
        </div>
      </SectionHeading>
      <Show
        when={adding()}
        fallback={
          <>
            {props.settings}
            {props.before}
            <div class="character-resource-grid">
              {props.children}
              <Show when={props.character?.resources}>
                <For each={props.character.resources}>
                  {(resource) =>
                    <Switch
                      fallback={
                        <CharacterResourceBar
                          track={false}
                          label={resource.custom_resources_name}
                          value={resource.value}
                          maximum={resource.custom_resources_max_value}
                          onDecrease={resource.value > 0 ? () => changeResourceValue(resource, resource.value - 1) : undefined}
                          onIncrease={resource.value < resource.custom_resources_max_value ? () => changeResourceValue(resource, resource.value + 1) : undefined}
                          onRemove={() => removeResource(resource)}
                        />
                      }
                    >
                      <Match when={resource.custom_resources_kind === 'bar'}>
                        <CharacterResourceBar
                          label={resource.custom_resources_name}
                          value={resource.value}
                          maximum={resource.custom_resources_max_value}
                          onDecrease={resource.value > 0 ? () => changeResourceValue(resource, resource.value - 1) : undefined}
                          onIncrease={resource.value < resource.custom_resources_max_value ? () => changeResourceValue(resource, resource.value + 1) : undefined}
                          onRemove={() => removeResource(resource)}
                        />
                      </Match>
                      <Match when={resource.custom_resources_kind === 'slots'}>
                        <CharacterResourceSlots
                          label={resource.custom_resources_name}
                          value={resource.value}
                          maximum={resource.custom_resources_max_value}
                          onChange={(value) => changeResourceValue(resource, value)}
                          onRemove={() => removeResource(resource)}
                        />
                      </Match>
                      <Match when={resource.custom_resources_kind === 'binary'}>
                        <CharacterToggleResource
                          label={resource.custom_resources_name}
                          active={resource.value === 1}
                          activeLabel={i18n().active}
                          inactiveLabel={i18n().inactive}
                          onToggle={() => changeResourceValue(resource, resource.value === 1 ? 0 : 1)}
                          onRemove={() => removeResource(resource)}
                        />
                      </Match>
                    </Switch>
                  }
                </For>
              </Show>
            </div>
          </>
        }
      >
        <div class="inset-panel damage-form">
          <Input label={i18n().name} value={name()} onInput={setName} required />
          <Input type="number" min="1" label={i18n().maxValue} value={value()} disabled={pending()} onInput={(next) => setValue(Math.max(1, Number.parseInt(next, 10) || 1))} />
          <Select label={i18n().kind} options={i18n().kinds} value={kind()} onSelect={setKind} />
          <div class="form-actions">
            <Button size="small" variant="ghost" disabled={pending()} onClick={() => setAdding(false)}>{i18n().cancel}</Button>
            <Button size="small" disabled={pending()} onClick={add}>{i18n().add}</Button>
          </div>
        </div>
      </Show>
    </section>
  );
};
