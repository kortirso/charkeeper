import { createMemo, createResource, createSignal, For, Show, batch } from 'solid-js';

import { Button, Checkbox, DisclosureCard, Input, Select } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { isSuccessResponse, localize, performResponse } from '../../../helpers';
import { updateCharacterAttributesRequest } from '../../../components/substances/character/api';
import { createWildForm, deleteWildForm, fetchWildForms, fetchWildTraits, updateWildForm } from './api';

const TRANSLATION = {
  en: {
    form: 'Current form',
    natural: 'Natural form',
    name: 'Form name',
    add: 'Add wild form',
    save: 'Save',
    cancel: 'Cancel',
    remove: 'Delete form',
    activeDeleteNotice: 'The character will return to its natural form.',
    empty: 'No wild forms yet.',
    edit: 'Edit wild form',
    noTraits: 'No traits selected.',
    decrease: 'Decrease',
    increase: 'Increase',
    groups: {
      wild: 'Wild form traits',
      Senses: 'Senses',
      Mobility: 'Mobility',
      Jumping: 'Jumping',
      Flying: 'Flying',
      Body: 'Body',
      'Natural Weapon': 'Natural weapon',
      Miscellaneous: 'Miscellaneous'
    }
  },
  ru: {
    form: 'Текущая форма',
    natural: 'Естественная форма',
    name: 'Название формы',
    add: 'Добавить дикую форму',
    save: 'Сохранить',
    cancel: 'Отменить',
    remove: 'Удалить форму',
    activeDeleteNotice: 'Персонаж вернётся в естественную форму.',
    empty: 'Диких форм пока нет.',
    edit: 'Редактировать дикую форму',
    noTraits: 'Способности пока не выбраны.',
    decrease: 'Уменьшить',
    increase: 'Увеличить',
    groups: {
      wild: 'Способности дикой формы',
      Senses: 'Чувства',
      Mobility: 'Подвижность',
      Jumping: 'Прыжки',
      Flying: 'Полёт',
      Body: 'Тело',
      'Natural Weapon': 'Природное оружие',
      Miscellaneous: 'Разное'
    }
  },
  es: {
    form: 'Forma actual',
    natural: 'Forma natural',
    name: 'Nombre de la forma',
    add: 'Añadir forma salvaje',
    save: 'Guardar',
    cancel: 'Cancelar',
    remove: 'Eliminar forma',
    activeDeleteNotice: 'El personaje volverá a su forma natural.',
    empty: 'Aún no hay formas salvajes.',
    edit: 'Editar forma salvaje',
    noTraits: 'No hay rasgos seleccionados.',
    decrease: 'Disminuir',
    increase: 'Aumentar',
    groups: {
      wild: 'Rasgos de forma salvaje',
      Senses: 'Sentidos',
      Mobility: 'Movilidad',
      Jumping: 'Salto',
      Flying: 'Vuelo',
      Body: 'Cuerpo',
      'Natural Weapon': 'Arma natural',
      Miscellaneous: 'Varios'
    }
  }
};

const WildFormEditor = (props) => {
  const [name, setName] = createSignal(props.form.name || ''); // eslint-disable-line solid/reactivity
  const [counts, setCounts] = createSignal(props.form.data?.ancestry_features || {}); // eslint-disable-line solid/reactivity

  const count = (trait) => counts()[trait.slug] || 0;
  const change = (trait, amount) => setCounts((current) => {
    const next = { ...current };
    const total = count(trait) + amount;
    if (total > 0) next[trait.slug] = total;
    else delete next[trait.slug];
    return next;
  });

  const save = (event) => {
    event.preventDefault();
    if (props.pending || !name().trim()) return;

    props.onSave({ name: name().trim(), ancestry_features: counts() });
  };

  return (
    <form class="form-panel" onSubmit={save}>
      <Input label={props.i18n.name} value={name()} maxLength={50} onInput={setName} required />
      <For each={Object.entries(props.groups)}>
        {([group, traits]) =>
          <details class="dc20-option-group">
            <summary>
              <span>{props.i18n.groups[group] || group}</span>
              <span class="dc20-option-group-count">{traits.reduce((total, trait) => total + count(trait), 0)}</span>
            </summary>
            <div class="dc20-option-group-content">
              <For each={traits}>
                {(trait) =>
                  <div class="dc20-ancestry-feature">
                    <Show
                      when={trait.info?.multiple}
                      fallback={
                        <Checkbox
                          checked={count(trait) > 0}
                          label={`${trait.title} (${trait.price})`}
                          onChange={(checked) => change(trait, checked ? 1 : -1)}
                        />
                      }
                    >
                      <div class="dc20-ancestry-stepper">
                        <Button size="small" variant="secondary" disabled={!count(trait)} aria-label={`${props.i18n.decrease} ${trait.title}`} onClick={() => change(trait, -1)}>−</Button>
                        <span>{count(trait)}</span>
                        <Button size="small" variant="secondary" aria-label={`${props.i18n.increase} ${trait.title}`} onClick={() => change(trait, 1)}>+</Button>
                        <span>{trait.title} ({trait.price})</span>
                      </div>
                    </Show>
                    <div class="dc20-ancestry-feature-description markdown-content" innerHTML={trait.description} /> {/* eslint-disable-line solid/no-innerhtml */}
                  </div>
                }
              </For>
            </div>
          </details>
        }
      </For>
      <div class="form-actions">
        <Button variant="ghost" disabled={props.pending} onClick={props.onCancel}>{props.i18n.cancel}</Button>
        <Button type="submit" disabled={props.pending || !name().trim()}>{props.i18n.save}</Button>
      </div>
    </form>
  );
};

const WildFormTraits = (props) => {
  const count = (trait) => props.form.data?.ancestry_features?.[trait.slug] || 0;
  const selected = createMemo(() => props.traits.filter((trait) => count(trait) > 0));

  return (
    <Show when={selected().length} fallback={<p class="dc20-detail">{props.empty}</p>}>
      <ul class="dc20-wild-form-traits">
        <For each={selected()}>
          {(trait) =>
            <li class="dc20-option-row">
              <span>{trait.title}</span>
              <Show when={count(trait) > 1}><span class="dc20-option-group-count">×{count(trait)}</span></Show>
            </li>
          }
        </For>
      </ul>
    </Show>
  );
};

export const Dc20WildForms = (props) => {
  const [expandedIds, setExpandedIds] = createSignal([]);
  const [editing, setEditing] = createSignal();
  const [pending, setPending] = createSignal(false);

  const [appState] = useAppState();
  const [locale] = useAppLocale();

  const [forms, { mutate: setForms }] = createResource(() => props.character.id, async (id) => (
    (await fetchWildForms(appState.accessToken, id)).wild_forms
  ));
  const [traits] = createResource(async () => (await fetchWildTraits(appState.accessToken)).features);

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const groups = createMemo(() => {
    const available = (traits() || []).filter((trait) => trait.price >= 0 && trait.slug !== 'natural_weapon');
    const grouped = {};

    for (const trait of available.sort((left, right) => left.price - right.price || left.title.localeCompare(right.title))) {
      const group = trait.origin_value === 'beastborn' ? trait.info?.group || 'Miscellaneous' : 'wild';
      (grouped[group] ||= []).push(trait);
    }
    return grouped;
  });

  const choices = createMemo(() => ({ natural: i18n().natural, ...Object.fromEntries(
    (forms() || []).map((form) => [form.id, form.name])
  ) }));

  const loading = () => forms() === undefined || traits() === undefined;

  const isExpanded = (id) => expandedIds().includes(id);
  const toggleForm = (id) => setExpandedIds((current) => current.includes(id)
    ? current.filter((value) => value !== id)
    : [...current, id]);

  const switchForm = async (value) => {
    setPending(true);
    const result = await updateCharacterAttributesRequest(appState.accessToken, 'dc20', props.character.id, {
      wild_form: value === 'natural' ? null : value
    });

    if (result.character) await props.onReloadCharacter();
    setPending(false);
  };

  const saveForm = async (payload) => {
    if (pending()) return;

    const id = editing().id;
    const characterId = props.character.id;

    setPending(true);
    const result = id
      ? await updateWildForm(appState.accessToken, characterId, id, payload)
      : await createWildForm(appState.accessToken, characterId, payload);

    performResponse(result, () => {
      batch(() => {
        setForms((current) => id
          ? current.map((form) => form.id === id ? result.wild_form : form)
          : [result.wild_form, ...current]);
        setEditing(undefined);
      });
    });
    if (result.wild_form && id && id === props.character.wild_form) await props.onReloadCharacter();
    setPending(false);
  };

  const removeForm = async (form) => {
    if (pending()) return;

    const active = form.id === props.character.wild_form;
    const question = `${i18n().remove} «${form.name}»?`;
    if (!window.confirm(active ? `${question} ${i18n().activeDeleteNotice}` : question)) return;

    setPending(true);
    const result = await deleteWildForm(appState.accessToken, props.character.id, form.id);

    if (isSuccessResponse(result)) {
      batch(() => {
        setForms((current) => current.filter((item) => item.id !== form.id));
        setExpandedIds((current) => current.filter((id) => id !== form.id));
      });
      await props.onReloadCharacter();
    }
    setPending(false);
  };

  return (
    <section class="wild-forms" aria-busy={loading()}>
      <Show when={!loading()} fallback={<div class="loading">…</div>}>
        <Show
          when={!editing()}
          fallback={
            <WildFormEditor
              form={editing()}
              groups={groups()}
              i18n={i18n()}
              pending={pending()}
              onSave={saveForm}
              onCancel={() => setEditing(undefined)}
            />
          }
        >
          <Select
            label={i18n().form}
            options={choices()}
            value={props.character.wild_form || 'natural'}
            disabled={pending()}
            onSelect={switchForm}
          />
          <Button class="responsive-action" disabled={pending()} onClick={() => setEditing({})}>{i18n().add}</Button>
          <Show when={forms().length > 0} fallback={<p class="empty-state">{i18n().empty}</p>}>
            <div class="feat-list">
              <For each={forms()}>
                {(form) =>
                  <DisclosureCard
                    title={form.name}
                    expanded={isExpanded(form.id)}
                    disabled={pending()}
                    editLabel={`${i18n().edit} «${form.name}»`}
                    deleteLabel={`${i18n().remove} «${form.name}»`}
                    onToggle={() => toggleForm(form.id)}
                    onEdit={() => setEditing(form)}
                    onDelete={() => removeForm(form)}
                  >
                    <WildFormTraits form={form} traits={traits()} empty={i18n().noTraits} />
                  </DisclosureCard>
                }
              </For>
            </div>
          </Show>
        </Show>
      </Show>
    </section>
  );
};
