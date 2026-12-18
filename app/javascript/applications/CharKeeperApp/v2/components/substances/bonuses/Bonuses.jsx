import { batch, createEffect, createMemo, createSignal, For, Show } from 'solid-js';
import { createStore } from 'solid-js/store';

import { Button, Checkbox, DisclosureCard, Input, Select } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { isSuccessResponse, localize } from '../../../helpers';
import { createBonusRequest, fetchBonusesRequest, removeBonusRequest, updateBonusRequest } from './api';

const TRANSLATION = {
  en: {
    active: 'Bonus is active',
    add: 'Add bonus',
    addModifier: 'Add modifier',
    cancel: 'Cancel',
    comment: 'Bonus name',
    delete: 'Delete',
    edit: 'Edit',
    empty: 'There are no bonuses yet.',
    formula: 'Formula',
    formulaHelp: 'You can use numbers, math, variables, comparisons and Dentaku functions. Examples: 2 * level; IF(level >= 5, 2, 1); MAX(1, level); SUM(1, level); ROUND(level / 2).',
    inactive: 'Bonus is inactive',
    modifier: 'Modifier',
    removeModifier: 'Remove modifier',
    save: 'Save',
    variables: 'Available variables'
  },
  ru: {
    active: 'Бонус активен',
    add: 'Добавить бонус',
    addModifier: 'Добавить модификатор',
    cancel: 'Отмена',
    comment: 'Название бонуса',
    delete: 'Удалить',
    edit: 'Изменить',
    empty: 'Бонусов пока нет.',
    formula: 'Формула',
    formulaHelp: 'Можно использовать числа, математические операции, переменные, сравнения и функции Dentaku. Примеры: 2 * level; IF(level >= 5, 2, 1); MAX(1, level); SUM(1, level); ROUND(level / 2).',
    inactive: 'Бонус неактивен',
    modifier: 'Модификатор',
    removeModifier: 'Удалить модификатор',
    save: 'Сохранить',
    variables: 'Доступные переменные'
  },
  es: {
    active: 'La bonificación está activa',
    add: 'Añadir bonificación',
    addModifier: 'Añadir modificador',
    cancel: 'Cancelar',
    comment: 'Nombre de la bonificación',
    delete: 'Eliminar',
    edit: 'Editar',
    empty: 'Todavía no hay bonificaciones.',
    formula: 'Fórmula',
    formulaHelp: 'Puedes usar números, operaciones matemáticas, variables, comparaciones y funciones de Dentaku. Ejemplos: 2 * level; IF(level >= 5, 2, 1); MAX(1, level); SUM(1, level); ROUND(level / 2).',
    inactive: 'La bonificación está inactiva',
    modifier: 'Modificador',
    removeModifier: 'Eliminar modificador',
    save: 'Guardar',
    variables: 'Variables disponibles'
  }
};

export const Bonuses = (props) => {
  const [bonuses, setBonuses] = createSignal(undefined);
  const [expandedIds, setExpandedIds] = createSignal([]);
  const [editingId, setEditingId] = createSignal();
  const [formOpen, setFormOpen] = createSignal(false);
  const [pending, setPending] = createSignal(false);
  const [form, setForm] = createStore({ comment: '', modifiers: [] });

  const [appState] = useAppState();
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const mapping = createMemo(() => localize(props.mapping, locale()));
  const character = () => props.character;
  const loading = createMemo(() => bonuses() === undefined);

  createEffect(() => {
    if (bonuses()) return;

    fetchBonusesRequest(appState.accessToken, character().provider, character().id).then((result) => {
      if (result.bonuses) setBonuses(result.bonuses);
    });
  });

  const selectedModifierKeys = () => form.modifiers.map((modifier) => modifier.key);
  const availableModifierKeys = () => Object.keys(mapping()).filter((key) => !selectedModifierKeys().includes(key));
  const modifierOptions = (index) => Object.fromEntries(
    Object.entries(mapping()).filter(([key]) => key === form.modifiers[index]?.key || !selectedModifierKeys().includes(key))
  );

  const closeForm = () => batch(() => {
    setEditingId();
    setForm({ comment: '', modifiers: [] });
    setFormOpen(false);
  });

  const openNew = () => batch(() => {
    const firstKey = Object.keys(mapping())[0];
    setEditingId();
    setForm({ comment: '', modifiers: firstKey ? [{ key: firstKey, type: 'add', value: '' }] : [] });
    setFormOpen(true);
  });

  const openEdit = (bonus) => batch(() => {
    setEditingId(bonus.id);
    setForm({
      comment: bonus.comment || '',
      modifiers: Object.entries(bonus.value || {}).map(([key, values]) => ({
        key,
        type: values.type || 'add',
        value: String(values.value ?? '')
      }))
    });
    setFormOpen(true);
  });

  const addModifier = () => {
    const key = availableModifierKeys()[0];
    if (key) setForm('modifiers', form.modifiers.length, { key, type: 'add', value: '' });
  };

  const removeModifier = (index) => setForm('modifiers', (modifiers) => modifiers.filter((_, itemIndex) => itemIndex !== index));

  const validModifiers = () => form.modifiers.filter((modifier) => modifier.value.trim());

  const save = async (event) => {
    event.preventDefault();
    if (!form.comment.trim() || validModifiers().length === 0 || pending()) return;

    setPending(true);

    const payload = {
      comment: form.comment.trim(),
      value: Object.fromEntries(validModifiers().map((modifier) => [
        modifier.key,
        { type: modifier.type || 'add', value: modifier.value.trim() }
      ]))
    };
    const result = await createBonusRequest(appState.accessToken, character().provider, character().id, payload);

    if (!isSuccessResponse(result)) {
      setPending(false);
      return;
    }

    if (editingId()) {
      const oldId = editingId();
      const oldBonus = bonuses().find((bonus) => bonus.id === oldId);
      if (oldBonus && !oldBonus.enabled) {
        const disableResult = await updateBonusRequest(
          appState.accessToken,
          character().provider,
          character().id,
          result.bonus.id,
          { enabled: false }
        );
        if (!isSuccessResponse(disableResult)) {
          await removeBonusRequest(appState.accessToken, character().provider, character().id, result.bonus.id);
          setPending(false);
          return;
        }
        result.bonus.enabled = false;
      }

      const removeResult = await removeBonusRequest(appState.accessToken, character().provider, character().id, oldId);
      if (!isSuccessResponse(removeResult)) {
        const rollbackResult = await removeBonusRequest(
          appState.accessToken,
          character().provider,
          character().id,
          result.bonus.id
        );
        if (!isSuccessResponse(rollbackResult)) setBonuses((current) => [result.bonus, ...current]);
        setPending(false);
        await props.onReloadCharacter?.();
        return;
      }
      setBonuses((current) => [result.bonus, ...current.filter((bonus) => bonus.id !== oldId)]);
    } else {
      setBonuses((current) => [result.bonus, ...current]);
    }

    setPending(false);
    closeForm();
    await props.onReloadCharacter?.();
  };

  const remove = async (bonusId) => {
    if (pending()) return;
    setPending(true);
    const result = await removeBonusRequest(appState.accessToken, character().provider, character().id, bonusId);
    if (isSuccessResponse(result)) {
      setBonuses((current) => current.filter((bonus) => bonus.id !== bonusId));
      await props.onReloadCharacter?.();
    }
    setPending(false);
  };

  const toggle = async (bonus) => {
    if (pending()) return;
    setPending(true);
    const result = await updateBonusRequest(
      appState.accessToken,
      character().provider,
      character().id,
      bonus.id,
      { enabled: !bonus.enabled }
    );
    if (isSuccessResponse(result)) {
      setBonuses((current) => current.map((item) => item.id === bonus.id ? { ...item, enabled: !item.enabled } : item));
      await props.onReloadCharacter?.();
    }
    setPending(false);
  };

  const isExpanded = (bonus) => expandedIds().includes(bonus.id);
  const toggleExpanded = (bonus) => setExpandedIds((current) => current.includes(bonus.id)
    ? current.filter((id) => id !== bonus.id)
    : [...current, bonus.id]);

  return (
    <section class="bonuses" aria-busy={loading()}>
      <Show
        when={!formOpen()}
        fallback={
          <form class="form-panel" onSubmit={save}>
            <Input label={i18n().comment} value={form.comment} onInput={(value) => setForm('comment', value)} required />
            <div class="bonus-form-help">
              <p>{i18n().formulaHelp}</p>
              <p><strong>{i18n().variables}:</strong> {(props.variables || []).join(', ')}</p>
            </div>
            <div class="bonus-modifier-list">
              <For each={form.modifiers}>
                {(modifier, index) =>
                  <div class="bonus-modifier-row">
                    <Select
                      label={i18n().modifier}
                      options={modifierOptions(index())}
                      selectedValue={modifier.key}
                      searchable
                      onSelect={(value) => setForm('modifiers', index(), 'key', value)}
                    />
                    <Input
                      label={i18n().formula}
                      value={modifier.value}
                      onInput={(value) => setForm('modifiers', index(), 'value', value)}
                      required
                    />
                    <Button
                      class="bonus-remove-modifier"
                      size="small"
                      variant="danger"
                      aria-label={i18n().removeModifier}
                      onClick={() => removeModifier(index())}
                    >
                      ×
                    </Button>
                  </div>
                }
              </For>
            </div>
            <Show when={availableModifierKeys().length > 0}>
              <Button class="responsive-action" size="small" variant="secondary" onClick={addModifier}>{i18n().addModifier}</Button>
            </Show>
            <div class="form-actions">
              <Button variant="ghost" disabled={pending()} onClick={closeForm}>{i18n().cancel}</Button>
              <Button disabled={pending() || !form.comment.trim() || validModifiers().length === 0} onClick={save}>{i18n().save}</Button>
            </div>
          </form>
        }
      >
        <Button class="responsive-action" onClick={openNew}>{i18n().add}</Button>
        <Show when={!loading()} fallback={<div class="loading">…</div>}>
          <Show when={bonuses().length > 0} fallback={<p class="empty-state">{i18n().empty}</p>}>
            <div class="bonus-list">
              <For each={bonuses()}>
                {(bonus) =>
                  <DisclosureCard
                    title={bonus.comment}
                    expanded={isExpanded(bonus)}
                    passive={!bonus.enabled}
                    disabled={pending()}
                    editLabel={`${i18n().edit} «${bonus.comment}»`}
                    deleteLabel={`${i18n().delete} «${bonus.comment}»`}
                    onToggle={() => toggleExpanded(bonus)}
                    onEdit={() => openEdit(bonus)}
                    onDelete={() => remove(bonus.id)}
                  >
                    <div class="feat-modifiers">
                      <For each={Object.entries(bonus.value || {})}>
                        {([key, values]) =>
                          <span>{mapping()[key] || key}: {values.value}</span>
                        }
                      </For>
                    </div>
                    <Checkbox
                      checked={bonus.enabled}
                      disabled={pending()}
                      label={bonus.enabled ? i18n().active : i18n().inactive}
                      onChange={() => toggle(bonus)}
                    />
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
