import { createMemo, createResource, createSignal, For, Show, batch } from 'solid-js';

import { Button, Checkbox, DisclosureCard, Input, Select } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse } from '../../../helpers';
import { SummonStats } from './SummonStats';
import { createSummon, deleteSummon, fetchSummonConfig, fetchSummons, updateSummon } from './api';

const TRANSLATION = {
  en: {
    active: 'Active summons',
    inactive: 'No active summons.',
    templates: 'Saved summons',
    empty: 'No saved summons.',
    add: 'Add summon',
    summon: 'Summon',
    dismiss: 'Dismiss',
    template: 'Summon to call',
    name: 'Name',
    kind: 'Creature type',
    edit: 'Edit summon',
    remove: 'Delete summon',
    cancel: 'Cancel',
    save: 'Save',
    general: 'Common traits',
    specific: 'Creature traits',
    points: 'Trait points',
    noTraits: 'No additional traits selected.',
    decrease: 'Decrease',
    increase: 'Increase',
    damage: 'Lose 1 HP',
    heal: 'Restore 1 HP',
    hp: 'HP'
  },
  ru: {
    active: 'Призванные существа',
    inactive: 'Сейчас никто не призван.',
    templates: 'Сохранённые прислужники',
    empty: 'Сохранённых прислужников пока нет.',
    add: 'Добавить прислужника',
    summon: 'Призвать',
    dismiss: 'Отозвать',
    template: 'Кого призвать',
    name: 'Имя',
    kind: 'Тип существа',
    edit: 'Редактировать прислужника',
    remove: 'Удалить прислужника',
    cancel: 'Отменить',
    save: 'Сохранить',
    general: 'Общие способности',
    specific: 'Способности типа',
    points: 'Очки способностей',
    noTraits: 'Дополнительные способности пока не выбраны.',
    decrease: 'Уменьшить',
    increase: 'Увеличить',
    damage: 'Снять 1 HP',
    heal: 'Восстановить 1 HP',
    hp: 'ОЗ'
  },
  es: {
    active: 'Invocaciones activas',
    inactive: 'No hay invocaciones activas.',
    templates: 'Invocaciones guardadas',
    empty: 'No hay invocaciones guardadas.',
    add: 'Añadir invocación',
    summon: 'Invocar',
    dismiss: 'Despedir',
    template: 'Criatura para invocar',
    name: 'Nombre',
    kind: 'Tipo de criatura',
    edit: 'Editar invocación',
    remove: 'Eliminar invocación',
    cancel: 'Cancelar',
    save: 'Guardar',
    general: 'Rasgos comunes',
    specific: 'Rasgos de la criatura',
    points: 'Puntos de rasgo',
    noTraits: 'No hay rasgos adicionales seleccionados.',
    decrease: 'Disminuir',
    increase: 'Aumentar',
    damage: 'Perder 1 PS',
    heal: 'Recuperar 1 PS',
    hp: 'PS'
  }
};

const specificTraits = (config, kind) => Object.entries(config.traits[kind] || {});
const chosenTraits = (config, kind, counts) => [...Object.entries(config.traits.general), ...specificTraits(config, kind)]
  .filter(([slug]) => counts?.[slug] > 0);
const traitCost = (traits, counts) => traits.reduce((total, [slug, trait]) => total + trait.price * (counts[slug] || 0), 0);

const SummonEditor = (props) => {
  const [name, setName] = createSignal(props.summon.name || ''); // eslint-disable-line solid/reactivity
  const [kind, setKind] = createSignal(props.summon.data?.kind || ''); // eslint-disable-line solid/reactivity
  const [counts, setCounts] = createSignal(props.summon.data?.ancestry_features || {}); // eslint-disable-line solid/reactivity

  const [locale] = useAppLocale();

  const commonTraits = createMemo(() => Object.entries(props.config.traits.general));

  const groups = createMemo(() => [
    { label: props.i18n.general, traits: commonTraits() },
    { label: props.i18n.specific, traits: specificTraits(props.config, kind()) }
  ]);

  const points = createMemo(() => {
    const selected = counts();
    return groups().reduce((total, group) => total + traitCost(group.traits, selected), 0);
  });

  const canSave = createMemo(() => !props.pending && !!name().trim() && !!kind());

  const changeKind = (value) => {
    setCounts((current) => Object.fromEntries(commonTraits().filter(([slug]) => current[slug]).map(([slug]) => [slug, current[slug]])));
    setKind(value);
  };

  const change = (slug, amount) => setCounts((current) => {
    const next = { ...current };
    const total = (Number(current[slug]) || 0) + amount;
    if (total > 0) next[slug] = total;
    else delete next[slug];
    return next;
  });

  const save = (event) => {
    event.preventDefault();
    if (!canSave()) return;

    const ancestryFeatures = Object.fromEntries(groups().flatMap(({ traits }) => traits
      .filter(([slug]) => counts()[slug] > 0)
      .map(([slug]) => [slug, Number(counts()[slug])])));
    props.onSave({ name: name().trim(), kind: kind(), ancestry_features: ancestryFeatures });
  };

  return (
    <form class="form-panel" onSubmit={save}>
      <Input label={props.i18n.name} value={name()} maxLength={50} onInput={setName} disabled={props.pending} required />
      <Select label={props.i18n.kind} options={props.kinds} value={kind()} onSelect={changeKind} disabled={props.pending || !!props.summon.id} />
      <p class="dc20-detail">{props.i18n.points} <strong>{points()}</strong></p>
      <For each={groups()}>
        {(group) =>
          <Show when={group.traits.length}>
            <details class="dc20-option-group">
              <summary>
                <span>{group.label}</span>
                <span class="dc20-option-group-count">{traitCost(group.traits, counts())}</span>
              </summary>
              <div class="dc20-option-group-content">
                <For each={group.traits}>
                  {([slug, trait]) => {
                    const title = () => localize(trait.title, locale());
                    const count = () => Number(counts()[slug]) || 0;

                    return (
                      <div class="dc20-ancestry-feature">
                        <Show when={trait.multiple} fallback={
                          <Checkbox
                            checked={count() > 0}
                            label={`${title()} (${trait.price})`}
                            disabled={props.pending}
                            onChange={(checked) => change(slug, checked ? 1 : -1)}
                          />
                        }>
                          <div class="dc20-ancestry-stepper">
                            <Button size="small" variant="secondary" disabled={props.pending || !count()} aria-label={`${props.i18n.decrease} ${title()}`} onClick={() => change(slug, -1)}>−</Button>
                            <span>{count()}</span>
                            <Button size="small" variant="secondary" disabled={props.pending} aria-label={`${props.i18n.increase} ${title()}`} onClick={() => change(slug, 1)}>+</Button>
                            <span>{title()} ({trait.price})</span>
                          </div>
                        </Show>
                        <p class="dc20-ancestry-feature-description">{localize(trait.description, locale())}</p>
                      </div>
                    );
                  }}
                </For>
              </div>
            </details>
          </Show>
        }
      </For>
      <div class="form-actions">
        <Button variant="ghost" disabled={props.pending} onClick={props.onCancel}>{props.i18n.cancel}</Button>
        <Button type="submit" disabled={!canSave()}>{props.i18n.save}</Button>
      </div>
    </form>
  );
};

export const Dc20Summons = (props) => {
  const [editing, setEditing] = createSignal();
  const [expandedIds, setExpandedIds] = createSignal([]);
  const [selectedId, setSelectedId] = createSignal();
  const [pending, setPending] = createSignal(false);

  const [appState] = useAppState();
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const [summons, { mutate: setSummons }] = createResource(() => props.character.id, async (id) => (
    (await fetchSummons(appState.accessToken, id)).summons
  ));

  const [config] = createResource(async () => (await fetchSummonConfig(appState.accessToken)).config);

  const kinds = createMemo(() => Object.fromEntries(Object.entries(config()?.kinds || {}).map(([kind, names]) => [kind, localize(names, locale())])));

  const loading = () => config() === undefined || summons() === undefined;
  const kindName = (summon) => kinds()[summon.data.kind] || summon.data.kind;
  const summonName = (summon) => `${summon.name} · ${kindName(summon)}`;

  const active = createMemo(() => (summons() || []).filter((summon) => summon.instances.length > 0));
  const activeCount = () => active().reduce((total, summon) => total + summon.instances.length, 0);
  const choices = createMemo(() => Object.fromEntries((summons() || []).map((summon) => [summon.id, summonName(summon)])));
  const selection = () => choices()[selectedId()] ? selectedId() : summons()?.[0]?.id;

  const replaceSummon = (updated) => setSummons((current) => current.map((summon) => summon.id === updated.id ? updated : summon));
  const toggle = (id) => setExpandedIds((current) => current.includes(id)
    ? current.filter((value) => value !== id)
    : [...current, id]);

  const save = async (payload) => {
    if (pending()) return;

    const id = editing().id;
    const token = appState.accessToken;
    const characterId = props.character.id;
    setPending(true);
    const result = id
      ? await updateSummon(token, characterId, id, { ...payload, operation: 'edit' })
      : await createSummon(token, characterId, payload);

    performResponse(
      result,
      function() {
        if (id) replaceSummon(result.summon);
        else {
          setSummons((current) => [result.summon, ...current]);
          setSelectedId(result.summon.id);
        }
        setEditing(undefined);
      }
    );
    setPending(false);
  };

  const adjust = async (id, operation, instanceId) => {
    if (pending()) return;

    setPending(true);
    const result = await updateSummon(appState.accessToken, props.character.id, id, { operation, instance_id: instanceId });
    performResponse(
      result,
      function() { replaceSummon(result.summon) }
    );
    setPending(false);
  };

  const remove = async (summon) => {
    if (pending() || !window.confirm(`${i18n().remove} «${summon.name}»?`)) return;

    setPending(true);
    const result = await deleteSummon(appState.accessToken, props.character.id, summon.id);
    performResponse(
      result,
      function() {
        batch(() => {
          setSummons((current) => current.filter((item) => item.id !== summon.id));
          setExpandedIds((current) => current.filter((id) => id !== summon.id));
        });
      }
    );
    setPending(false);
  };

  return (
    <section class="dc20-summons" aria-busy={loading()}>
      <Show when={!loading()} fallback={<div class="loading">…</div>}>
        <Show when={editing()} keyed fallback={
          <>
            <section class="dc20-summon-panel">
              <h3>{i18n().active} <span class="dc20-option-group-count">{activeCount()}</span></h3>
              <Show when={summons().length > 0}>
                <div class="dc20-summon-controls">
                  <Select containerClass="dc20-summon-select" label={i18n().template} options={choices()} value={selection()} disabled={pending()} onSelect={setSelectedId} />
                  <Button disabled={pending() || !selection()} onClick={() => adjust(selection(), 'summon')}>{i18n().summon}</Button>
                </div>
              </Show>
              <Show when={activeCount() > 0} fallback={<p class="dc20-detail">{i18n().inactive}</p>}>
                <For each={active().map((summon) => summon.id)}>
                  {(id) => {
                    const summon = createMemo((previous) => active().find((item) => item.id === id) || previous);

                    return (
                      <div class="dc20-summon-group">
                        <h4>{summonName(summon())} <span class="dc20-option-group-count">{summon().instances.length}</span></h4>
                        <For each={summon().instances.map((instance) => instance.id)}>
                          {(instanceId, index) => {
                            const instance = createMemo((previous) => summon().instances.find((item) => item.id === instanceId) || previous);

                            return (
                              <div class="dc20-summon-instance">
                                <div class="dc20-summon-instance-header">
                                  <span>#{index() + 1}</span>
                                  <div class="dc20-summon-health">
                                    <Button size="small" variant="secondary" disabled={pending()} aria-label={i18n().damage} onClick={() => adjust(id, 'damage', instanceId)}>−</Button>
                                    <span class="dc20-summon-hp">{instance().current}/{instance().max} {i18n().hp}</span>
                                    <Button size="small" variant="secondary" disabled={pending() || instance().current >= instance().max} aria-label={i18n().heal} onClick={() => adjust(id, 'heal', instanceId)}>+</Button>
                                  </div>
                                  <Button class="dc20-summon-dismiss" size="small" variant="ghost" disabled={pending()} onClick={() => adjust(id, 'dismiss', instanceId)}>{i18n().dismiss}</Button>
                                </div>
                                <Show when={instance().stats}>
                                  <SummonStats
                                    name={summon().name}
                                    instance={instance()}
                                    traits={chosenTraits(config(), summon().data.kind, instance().ancestry_features)}
                                    onOpenRoll={props.onOpenRoll}
                                  />
                                </Show>
                              </div>
                            );
                          }}
                        </For>
                      </div>
                    );
                  }}
                </For>
              </Show>
            </section>
            <section class="dc20-summon-panel">
              <h3>{i18n().templates}</h3>
              <Button class="responsive-action" disabled={pending()} onClick={() => setEditing({})}>{i18n().add}</Button>
              <Show when={summons().length > 0} fallback={<p class="empty-state">{i18n().empty}</p>}>
                <div class="feat-list">
                  <For each={summons()}>
                    {(summon) => {
                      const counts = summon.data.ancestry_features || {};
                      const traits = chosenTraits(config(), summon.data.kind, counts);

                      return (
                        <DisclosureCard
                          title={summonName(summon)}
                          expanded={expandedIds().includes(summon.id)}
                          disabled={pending()}
                          editLabel={`${i18n().edit} «${summon.name}»`}
                          deleteLabel={`${i18n().remove} «${summon.name}»`}
                          onToggle={() => toggle(summon.id)}
                          onEdit={() => setEditing(summon)}
                          onDelete={() => remove(summon)}
                        >
                          <p class="dc20-detail">{summon.max_health} {i18n().hp}</p>
                          <Show when={traits.length} fallback={<p class="dc20-detail">{i18n().noTraits}</p>}>
                            <ul class="dc20-wild-form-traits">
                              <For each={traits}>
                                {([slug, trait]) =>
                                  <li class="dc20-option-row">
                                    <span>{localize(trait.title, locale())}</span>
                                    <Show when={counts[slug] > 1}><span class="dc20-option-group-count">×{counts[slug]}</span></Show>
                                  </li>
                                }
                              </For>
                            </ul>
                          </Show>
                        </DisclosureCard>
                      );
                    }}
                  </For>
                </div>
              </Show>
            </section>
          </>
        }>
          {(summon) => <SummonEditor summon={summon} config={config()} kinds={kinds()} i18n={i18n()} pending={pending()} onSave={save} onCancel={() => setEditing(undefined)} />}
        </Show>
      </Show>
    </section>
  );
};
