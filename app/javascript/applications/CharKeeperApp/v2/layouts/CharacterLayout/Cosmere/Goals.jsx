import { batch, createEffect, createMemo, createSignal, For, Show } from 'solid-js';
import { Key } from '@solid-primitives/keyed';

import { Close } from '../../../assets';
import { Button, CharacterResourceSlots, Input, TextArea } from '../../../components';
import { updateCharacterAttributesRequest } from '../../../components/substances/character/api';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse } from '../../../helpers';

const TRANSLATION = {
  en: {
    addConnection: 'Add connection',
    addGoal: 'Add goal',
    cancel: 'Cancel',
    connection: 'Connection',
    connections: 'Connections',
    deleteConnection: 'Delete connection',
    deleteGoal: 'Delete goal',
    edit: 'Edit',
    emptyConnections: 'There are no connections yet.',
    emptyGoals: 'There are no goals yet.',
    goal: 'Goal',
    goals: 'Goals',
    obstacle: 'Obstacle',
    progress: 'Progress',
    purpose: 'Purpose',
    save: 'Save',
    title: 'Goals and connections'
  },
  ru: {
    addConnection: 'Добавить отношение',
    addGoal: 'Добавить цель',
    cancel: 'Отмена',
    connection: 'Отношение',
    connections: 'Отношения',
    deleteConnection: 'Удалить отношение',
    deleteGoal: 'Удалить цель',
    edit: 'Изменить',
    emptyConnections: 'Отношений пока нет.',
    emptyGoals: 'Целей пока нет.',
    goal: 'Цель',
    goals: 'Цели',
    obstacle: 'Препятствие',
    progress: 'Выполнение',
    purpose: 'Намерение',
    save: 'Сохранить',
    title: 'Цели и отношения'
  },
  es: {
    addConnection: 'Añadir conexión',
    addGoal: 'Añadir meta',
    cancel: 'Cancelar',
    connection: 'Conexión',
    connections: 'Conexiones',
    deleteConnection: 'Eliminar conexión',
    deleteGoal: 'Eliminar meta',
    edit: 'Editar',
    emptyConnections: 'Todavía no hay conexiones.',
    emptyGoals: 'Todavía no hay metas.',
    goal: 'Meta',
    goals: 'Metas',
    obstacle: 'Obstáculo',
    progress: 'Progreso',
    purpose: 'Propósito',
    save: 'Guardar',
    title: 'Metas y conexiones'
  }
};

const nextId = (items) => items.reduce((maximum, item) => Math.max(maximum, Number(item.id) || 0), 0) + 1;

export const CosmereGoals = (props) => {
  const [editing, setEditing] = createSignal(false);
  const [pending, setPending] = createSignal(false);
  const [purpose, setPurpose] = createSignal('');
  const [obstacle, setObstacle] = createSignal('');
  const [goals, setGoals] = createSignal([]);
  const [connections, setConnections] = createSignal([]);

  const [appState] = useAppState();
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const valid = createMemo(() => purpose().trim() && obstacle().trim()
    && goals().every((goal) => goal.text.trim())
    && connections().every((connection) => connection.text.trim()));

  const reset = () => batch(() => {
    setPurpose(props.character.purpose || '');
    setObstacle(props.character.obstacle || '');
    setGoals((props.character.goals || []).map((goal) => ({ ...goal })));
    setConnections((props.character.connections || []).map((connection) => ({ ...connection })));
  });

  createEffect(() => {
    props.character.id;
    if (!editing()) reset();
  });

  const updateCharacter = async (payload, onSuccess) => {
    if (pending()) return;

    setPending(true);
    const result = await updateCharacterAttributesRequest(appState.accessToken, 'cosmere', props.character.id, payload);
    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        props.onReplaceCharacter(result.character);
        onSuccess?.();
      }
    );
    setPending(false);
  };

  const cancelEditing = () => batch(() => {
    reset();
    setEditing(false);
  });

  const addGoal = () => setGoals((current) => [
    ...current,
    { id: nextId(current), text: '', counter: 0 }
  ]);

  const addConnection = () => setConnections((current) => [
    ...current,
    { id: nextId(current), text: '' }
  ]);

  const changeGoal = (id, values) => setGoals((current) => current.map((goal) => goal.id === id ? { ...goal, ...values } : goal));
  const changeConnection = (id, text) => setConnections((current) => current.map((connection) => (
    connection.id === id ? { ...connection, text } : connection
  )));
  const removeGoal = (id) => setGoals((current) => current.filter((goal) => goal.id !== id));
  const removeConnection = (id) => setConnections((current) => current.filter((connection) => connection.id !== id));

  const save = (event) => {
    event.preventDefault();
    if (!valid()) return;

    updateCharacter({
      purpose: purpose().trim(),
      obstacle: obstacle().trim(),
      goals: goals().map((goal) => ({ ...goal, text: goal.text.trim(), counter: Number(goal.counter || 0) })),
      connections: connections().map((connection) => ({ ...connection, text: connection.text.trim() }))
    }, () => setEditing(false));
  };

  const changeProgress = (goal, counter) => {
    const nextGoals = (props.character.goals || []).map((item) => item.id === goal.id ? { ...item, counter } : item);
    updateCharacter({ goals: nextGoals });
  };

  return (
    <section class="cosmere-goals">
      <div class="character-stat-heading">
        <div><h2>{i18n().title}</h2></div>
        <Show
          when={editing()}
          fallback={<Button size="small" variant="ghost" onClick={() => setEditing(true)}>{i18n().edit}</Button>}
        >
          <div class="character-stat-edit-actions">
            <Button size="small" variant="ghost" disabled={pending()} onClick={cancelEditing}>{i18n().cancel}</Button>
            <Button size="small" disabled={pending() || !valid()} onClick={save}>{i18n().save}</Button>
          </div>
        </Show>
      </div>
      <Show
        when={!editing()}
        fallback={
          <form class="cosmere-goals-editor" onSubmit={save}>
            <div class="character-details-grid">
              <TextArea
                label={i18n().purpose}
                maxlength="200"
                rows="3"
                value={purpose()}
                onInput={setPurpose}
                required
              />
              <TextArea
                label={i18n().obstacle}
                maxlength="200"
                rows="3"
                value={obstacle()}
                onInput={setObstacle}
                required
              />
            </div>
            <section class="cosmere-goals-editor-section">
              <div class="character-section-heading">
                <h2>{i18n().goals}</h2>
                <Button size="small" variant="secondary" onClick={addGoal}>{i18n().addGoal}</Button>
              </div>
              <Key each={goals()} by={item => item.id}>
                {(goal) =>
                  <div class="cosmere-connection-editor-item">
                    <Input
                      label={i18n().goal}
                      maxlength="100"
                      value={goal().text}
                      onInput={(text) => changeGoal(goal().id, { text })}
                      required
                    />
                    <Button
                      class="cosmere-goal-remove"
                      size="small"
                      variant="danger"
                      aria-label={i18n().deleteGoal}
                      title={i18n().deleteGoal}
                      onClick={() => removeGoal(goal().id)}
                    ><Close size={18} /></Button>
                  </div>
                }
              </Key>
            </section>
            <section class="cosmere-goals-editor-section">
              <div class="character-section-heading">
                <h2>{i18n().connections}</h2>
                <Button size="small" variant="secondary" onClick={addConnection}>{i18n().addConnection}</Button>
              </div>
              <Key each={connections()} by={item => item.id}>
                {(connection) =>
                  <div class="cosmere-connection-editor-item">
                    <Input
                      label={i18n().connection}
                      maxlength="100"
                      value={connection().text}
                      onInput={(text) => changeConnection(connection().id, text)}
                      required
                    />
                    <Button
                      class="cosmere-goal-remove"
                      size="small"
                      variant="danger"
                      aria-label={i18n().deleteConnection}
                      title={i18n().deleteConnection}
                      onClick={() => removeConnection(connection().id)}
                    ><Close size={18} /></Button>
                  </div>
                }
              </Key>
            </section>
          </form>
        }
      >
        <div class="character-details-grid">
          <article class="character-detail-card character-detail-card-primary">
            <span>{i18n().purpose}</span>
            <strong>{props.character.purpose || '—'}</strong>
          </article>
          <article class="character-detail-card character-detail-card-primary">
            <span>{i18n().obstacle}</span>
            <strong>{props.character.obstacle || '—'}</strong>
          </article>
        </div>
        <section class="cosmere-goals-section">
          <div class="character-section-heading"><h2>{i18n().goals}</h2></div>
          <Show when={(props.character.goals || []).length > 0} fallback={<p class="empty-state">{i18n().emptyGoals}</p>}>
            <div class="cosmere-goal-list">
              <For each={props.character.goals || []}>
                {(goal) =>
                  <article class="cosmere-goal-item">
                    <p>{goal.text}</p>
                    <CharacterResourceSlots
                      compact
                      label={i18n().progress}
                      value={goal.counter}
                      maximum={3}
                      onChange={pending() ? undefined : (counter) => changeProgress(goal, counter)}
                    />
                  </article>
                }
              </For>
            </div>
          </Show>
        </section>
        <section class="cosmere-goals-section">
          <div class="character-section-heading"><h2>{i18n().connections}</h2></div>
          <Show when={(props.character.connections || []).length > 0} fallback={<p class="empty-state">{i18n().emptyConnections}</p>}>
            <div class="cosmere-connection-list">
              <For each={props.character.connections || []}>
                {(connection) =>
                  <article class="cosmere-connection-item">{connection.text}</article>
                }
              </For>
            </div>
          </Show>
        </section>
      </Show>
    </section>
  );
};
