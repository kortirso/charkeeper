import { batch, createEffect, createMemo, createSignal, For, Show } from 'solid-js';
import { createStore } from 'solid-js/store';

import { Button, Checkbox, Input, Select, TextArea } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { isSuccessResponse, localize } from '../../../helpers';
import {
  createDaggerheartCraftRequest, createDaggerheartProjectRequest, fetchDaggerheartCraftsRequest,
  fetchDaggerheartProjectsRequest, performRestRequest, removeDaggerheartProjectRequest,
  updateDaggerheartProjectRequest
} from './api';

const TRANSLATION = {
  en: {
    actions: {
      clear_armor_slots: 'Clear {{amount}} Armor Slots',
      clear_health: 'Clear {{amount}} Hit Points',
      clear_stress: 'Clear {{amount}} Stress',
      craft: 'Craft an item',
      gain_double_hope: 'Gain 2 Hope with a party member',
      gain_hope: 'Gain 1 Hope',
      project: 'Work on a project'
    },
    all: 'all',
    addProject: 'Add project',
    autoProject: 'Roll project progress against a difficulty',
    autoRolls: 'Roll recovery dice automatically',
    cancel: 'Cancel',
    complete: 'Rest completed',
    completed: 'Completed',
    complexity: 'Complexity',
    confirmDelete: 'Delete project',
    craftComplete: 'Crafted {{amount}} × {{item}}',
    craftError: 'The rest was completed, but the item could not be crafted.',
    craftItem: 'Item to craft',
    craftRecipe: 'Recipe',
    description: 'Move Domain cards freely between loadout and vault, then choose two downtime actions.',
    editProject: 'Edit project',
    error: 'Could not complete the action.',
    firstAction: 'First downtime action',
    long: 'Long rest',
    manualProgress: 'Project progress',
    noProjects: 'No projects yet.',
    project: 'Project',
    projectDc: 'Progress check difficulty',
    projectDescription: 'Description',
    projectDescriptionHint: 'Markdown is supported',
    projects: 'Projects',
    projectTitle: 'Project title',
    rest: 'Take a rest',
    save: 'Save',
    secondAction: 'Second downtime action',
    session: 'Between sessions',
    short: 'Short rest',
    type: 'Rest type'
  },
  ru: {
    actions: {
      clear_armor_slots: 'Очистить {{amount}} слотов брони',
      clear_health: 'Очистить {{amount}} ран',
      clear_stress: 'Очистить {{amount}} ячеек стресса',
      craft: 'Изготовить предмет',
      gain_double_hope: 'Получить 2 Надежды с товарищем',
      gain_hope: 'Получить 1 Надежду',
      project: 'Работать над проектом'
    },
    all: 'все',
    addProject: 'Добавить проект',
    autoProject: 'Бросить прогресс проекта против сложности',
    autoRolls: 'Автоматически бросить кости восстановления',
    cancel: 'Отменить',
    complete: 'Отдых завершён',
    completed: 'Завершён',
    complexity: 'Сложность',
    confirmDelete: 'Удалить проект',
    craftComplete: 'Изготовлено: {{amount}} × {{item}}',
    craftError: 'Отдых завершён, но предмет изготовить не удалось.',
    craftItem: 'Изготавливаемый предмет',
    craftRecipe: 'Рецепт',
    description: 'Свободно переместите карты домена между инвентарём и хранилищем, затем выберите два действия отдыха.',
    editProject: 'Редактировать проект',
    error: 'Не удалось выполнить действие.',
    firstAction: 'Первое действие отдыха',
    long: 'Длинный отдых',
    manualProgress: 'Прогресс проекта',
    noProjects: 'Проектов пока нет.',
    project: 'Проект',
    projectDc: 'Сложность проверки прогресса',
    projectDescription: 'Описание',
    projectDescriptionHint: 'Поддерживается Markdown',
    projects: 'Проекты',
    projectTitle: 'Название проекта',
    rest: 'Провести отдых',
    save: 'Сохранить',
    secondAction: 'Второе действие отдыха',
    session: 'Между сессиями',
    short: 'Короткий отдых',
    type: 'Тип отдыха'
  },
  es: {
    actions: {
      clear_armor_slots: 'Limpiar {{amount}} ranuras de armadura',
      clear_health: 'Limpiar {{amount}} Puntos de Golpe',
      clear_stress: 'Limpiar {{amount}} Estrés',
      craft: 'Fabricar un objeto',
      gain_double_hope: 'Ganar 2 Esperanzas con un compañero',
      gain_hope: 'Ganar 1 Esperanza',
      project: 'Trabajar en un proyecto'
    },
    all: 'todos los',
    addProject: 'Añadir proyecto',
    autoProject: 'Tirar progreso contra una dificultad',
    autoRolls: 'Tirar automáticamente los dados de recuperación',
    cancel: 'Cancelar',
    complete: 'Descanso completado',
    completed: 'Completado',
    complexity: 'Complejidad',
    confirmDelete: 'Eliminar proyecto',
    craftComplete: 'Fabricado: {{amount}} × {{item}}',
    craftError: 'El descanso se completó, pero no se pudo fabricar el objeto.',
    craftItem: 'Objeto a fabricar',
    craftRecipe: 'Receta',
    description: 'Mueve libremente las cartas de Dominio entre equipamiento y bóveda, luego elige dos acciones.',
    editProject: 'Editar proyecto',
    error: 'No se pudo completar la acción.',
    firstAction: 'Primera acción de descanso',
    long: 'Descanso largo',
    manualProgress: 'Progreso del proyecto',
    noProjects: 'Aún no hay proyectos.',
    project: 'Proyecto',
    projectDc: 'Dificultad de la prueba de progreso',
    projectDescription: 'Descripción',
    projectDescriptionHint: 'Se admite Markdown',
    projects: 'Proyectos',
    projectTitle: 'Título del proyecto',
    rest: 'Tomar un descanso',
    save: 'Guardar',
    secondAction: 'Segunda acción de descanso',
    session: 'Entre sesiones',
    short: 'Descanso corto',
    type: 'Tipo de descanso'
  }
};

const ACTIONS = ['clear_health', 'clear_stress', 'clear_armor_slots', 'gain_hope', 'gain_double_hope'];

const interpolate = (value, replacements) => Object.entries(replacements).reduce(
  (result, [key, replacement]) => result.replace(`{{${key}}}`, replacement), value
);

export const DaggerheartRest = (props) => {
  const [projects, setProjects] = createSignal(undefined);
  const [recipes, setRecipes] = createSignal(undefined);
  const [editingProject, setEditingProject] = createSignal(false);
  const [type, setType] = createSignal();
  const [firstAction, setFirstAction] = createSignal();
  const [secondAction, setSecondAction] = createSignal();
  const [makeRolls, setMakeRolls] = createSignal(false);
  const [projectId, setProjectId] = createSignal();
  const [autoProjectRolls, setAutoProjectRolls] = createSignal(false);
  const [projectRoll, setProjectRoll] = createSignal('1');
  const [recipeId, setRecipeId] = createSignal();
  const [craftItemId, setCraftItemId] = createSignal();
  const [feedback, setFeedback] = createSignal();
  const [error, setError] = createSignal(false);
  const [projectForm, setProjectForm] = createStore({ title: '', description: '', complexity: 1 });

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const types = createMemo(() => ({ short: i18n().short, long: i18n().long, session: i18n().session }));

  const projectOptions = createMemo(() => Object.fromEntries(
    (projects() || []).map((project) => [String(project.id), project.title])
  ));

  const recipeOptions = createMemo(() => Object.fromEntries(
    (recipes() || []).map((recipe) => [String(recipe.id), localize(recipe.name, locale())])
  ));

  const selectedRecipe = createMemo(() => (recipes() || []).find((recipe) => String(recipe.id) === String(recipeId())));

  const craftItemOptions = createMemo(() => Object.fromEntries(
    (selectedRecipe()?.items || []).map((item) => [String(item.id), localize(item.name, locale())])
  ));

  const selectedCraftItem = createMemo(() => (
    selectedRecipe()?.items || []
  ).find((item) => String(item.id) === String(craftItemId())));

  const usesProject = () => firstAction() === 'project' || secondAction() === 'project';
  const craftAmount = () => [firstAction(), secondAction()].filter((action) => action === 'craft').length;
  const usesCraft = () => craftAmount() > 0;
  const canRest = () => type() && (type() === 'session' || (firstAction() && secondAction()))
    && (!usesProject() || projectId())
    && (!usesCraft() || (recipeId() && craftItemId()));

  const recoveryAmount = () => type() === 'short' ? `1d4+${props.character.tier}` : i18n().all;

  const actionOptions = createMemo(() => {
    if (!type() || type() === 'session') return {};

    const result = Object.fromEntries(ACTIONS.map((action) => [
      action,
      interpolate(i18n().actions[action], { amount: recoveryAmount() })
    ]));
    if (type() === 'long') result.project = i18n().actions.project;
    if ((recipes() || []).length > 0) result.craft = i18n().actions.craft;

    return result;
  });

  const loadProjects = async () => {
    const result = await fetchDaggerheartProjectsRequest(appState.accessToken, props.character.id);
    if (result.projects) setProjects(result.projects);

    else {
      batch(() => {
        setProjects([]);
        setError(true);
        setFeedback(result.errors_list?.join(', ') || i18n().error);
      });
    }
  };

  const loadRecipes = async () => {
    const result = await fetchDaggerheartCraftsRequest(appState.accessToken, props.character.id);
    setRecipes(result.tools || []);
  };

  createEffect(() => {
    props.character.id;
    batch(() => {
      setProjects(undefined);
      setRecipes(undefined);
    });
    loadProjects();
    loadRecipes();
  });

  const selectType = (nextType) => {
    batch(() => {
      setType(nextType);
      setFirstAction();
      setSecondAction();
      setProjectId();
      setRecipeId();
      setCraftItemId();
      setMakeRolls(false);
    });
  };

  const selectRecipe = (nextRecipeId) => {
    const recipe = (recipes() || []).find((item) => String(item.id) === String(nextRecipeId));
    batch(() => {
      setRecipeId(nextRecipeId);
      setCraftItemId(recipe?.items.length === 1 ? String(recipe.items[0].id) : undefined);
    });
  };

  const summarizeRolls = (rolls = {}) => Object.entries(rolls)
    .filter(([key]) => key !== 'project_total')
    .map(([key, result]) => {
      if (key === 'project') return `${i18n().project}: +${rolls.project_total || 0}`;
      return `${actionOptions()[key] || key}: ${result.total}`;
    })
    .join(' · ');

  const performRest = async () => {
    if (!canRest()) return;

    const restOptions = {
      clear_health: 0,
      clear_stress: 0,
      clear_armor_slots: 0,
      gain_hope: 0,
      gain_double_hope: 0,
      project: 0
    };
    [firstAction(), secondAction()].forEach((action) => {
      if (Object.hasOwn(restOptions, action)) restOptions[action] += 1;
    });

    const result = await performRestRequest(appState.accessToken, props.character.provider, props.character.id, {
      value: type(),
      options: restOptions,
      make_rolls: makeRolls(),
      project: {
        id: projectId(),
        manual_roll: autoProjectRolls() ? null : Number(projectRoll()),
        dc: autoProjectRolls() ? Number(projectRoll()) : null
      }
    });

    if (isSuccessResponse(result)) {
      const craftResult = usesCraft()
        ? await createDaggerheartCraftRequest(appState.accessToken, props.character.id, {
          item_id: craftItemId(),
          amount: craftAmount()
        })
        : undefined;
      await props.onReloadCharacter?.();
      if (usesProject()) await loadProjects();

      const restSummary = summarizeRolls(result.rolls) || i18n().complete;
      const craftSummary = usesCraft() && isSuccessResponse(craftResult)
        ? interpolate(i18n().craftComplete, {
          amount: craftAmount(),
          item: localize(selectedCraftItem().name, locale())
        })
        : undefined;
      const craftFailed = usesCraft() && !isSuccessResponse(craftResult);

      batch(() => {
        setFirstAction();
        setSecondAction();
        setProjectId();
        setRecipeId();
        setCraftItemId();
        setMakeRolls(false);
        setError(craftFailed);
        setFeedback(craftFailed ? i18n().craftError : [restSummary, craftSummary].filter(Boolean).join(' · '));
      });
    } else {
      setError(true);
      setFeedback(result.errors_list?.join(', ') || i18n().error);
    }
  };

  const resetProjectForm = () => {
    batch(() => {
      setProjectForm({ title: '', description: '', complexity: 1 });
      setEditingProject(false);
    });
  };

  const addProject = () => {
    batch(() => {
      setProjectForm({ title: '', description: '', complexity: 1 });
      setEditingProject(true);
    });
  };

  const editProject = (project) => {
    batch(() => {
      setProjectForm({
        id: project.id,
        title: project.title,
        description: project.description || '',
        complexity: project.complexity
      });
      setEditingProject(true);
    });
  };

  const saveProject = async () => {
    const payload = { project: { ...projectForm, complexity: Number(projectForm.complexity) } };
    const result = projectForm.id
      ? await updateDaggerheartProjectRequest(appState.accessToken, props.character.id, projectForm.id, payload)
      : await createDaggerheartProjectRequest(appState.accessToken, props.character.id, payload);

    if (isSuccessResponse(result)) {
      setProjects((current) => projectForm.id
        ? current.map((project) => project.id === projectForm.id ? result.project : project)
        : [result.project, ...current]);
      resetProjectForm();
      setError(false);
      setFeedback();
    } else {
      setError(true);
      setFeedback(result.errors_list?.join(', ') || i18n().error);
    }
  };

  const removeProject = async (projectIdToRemove) => {
    const result = await removeDaggerheartProjectRequest(appState.accessToken, props.character.id, projectIdToRemove);
    if (isSuccessResponse(result)) {
      setProjects((current) => current.filter((project) => project.id !== projectIdToRemove));
      if (String(projectId()) === String(projectIdToRemove)) setProjectId();
    } else {
      setError(true);
      setFeedback(result.errors_list?.join(', ') || i18n().error);
    }
  };

  return (
    <div class="rest-form daggerheart-rest-form">
      <section class="rest-section">
        <p class="rest-description">{i18n().description}</p>
        <Select label={i18n().type} options={types()} value={type()} onChange={selectType} />
        <Show when={type() && type() !== 'session'}>
          <Checkbox checked={makeRolls()} label={i18n().autoRolls} onChange={setMakeRolls} />
          <div class="rest-action-grid">
            <Select label={i18n().firstAction} options={actionOptions()} value={firstAction()} onChange={setFirstAction} />
            <Select label={i18n().secondAction} options={actionOptions()} value={secondAction()} onChange={setSecondAction} />
          </div>
          <Show when={usesProject()}>
            <Select label={i18n().project} options={projectOptions()} value={projectId()} onChange={setProjectId} />
            <Show when={projectId()}>
              <Checkbox checked={autoProjectRolls()} label={i18n().autoProject} onChange={setAutoProjectRolls} />
              <Input
                type="number"
                min="1"
                label={autoProjectRolls() ? i18n().projectDc : i18n().manualProgress}
                value={projectRoll()}
                onInput={setProjectRoll}
              />
            </Show>
          </Show>
          <Show when={usesCraft()}>
            <div class="rest-craft-fields">
              <Select label={i18n().craftRecipe} options={recipeOptions()} value={recipeId()} onChange={selectRecipe} />
              <Show when={selectedRecipe()?.description}>
                <p class="rest-craft-description">{selectedRecipe().description}</p>
              </Show>
              <Show when={recipeId()}>
                <Select label={i18n().craftItem} options={craftItemOptions()} value={craftItemId()} onChange={setCraftItemId} />
              </Show>
              <Show when={selectedCraftItem()?.description}>
                <p class="rest-craft-description">{selectedCraftItem().description}</p>
              </Show>
            </div>
          </Show>
        </Show>
        <Show when={feedback()}>
          <p class="rest-feedback" classList={{ error: error() }} role={error() ? 'alert' : 'status'}>{feedback()}</p>
        </Show>
        <Button disabled={!canRest()} onClick={performRest}>{i18n().rest}</Button>
      </section>
      <section class="rest-projects">
        <div class="rest-projects-heading">
          <h3>{i18n().projects}</h3>
          <Show when={!editingProject()}>
            <Button size="small" variant="secondary" onClick={addProject}>{i18n().addProject}</Button>
          </Show>
        </div>
        <Show when={editingProject()}>
          <div class="rest-project-form">
            <Input
              label={i18n().projectTitle}
              value={projectForm.title}
              onInput={(title) => setProjectForm('title', title)}
            />
            <TextArea
              rows="5"
              label={i18n().projectDescription}
              hint={i18n().projectDescriptionHint}
              value={projectForm.description}
              onInput={(description) => setProjectForm('description', description)}
            />
            <Input
              type="number"
              min="1"
              label={i18n().complexity}
              value={projectForm.complexity}
              onInput={(complexity) => setProjectForm('complexity', complexity)}
            />
            <div class="rest-project-form-actions">
              <Button variant="ghost" onClick={resetProjectForm}>{i18n().cancel}</Button>
              <Button disabled={!projectForm.title.trim()} onClick={saveProject}>{i18n().save}</Button>
            </div>
          </div>
        </Show>
        <Show
          when={projects() !== undefined && !editingProject()}
          fallback={<Show when={!editingProject()}><div class="loading" /></Show>}
        >
          <Show when={projects().length > 0} fallback={<p class="rest-empty">{i18n().noProjects}</p>}>
            <div class="rest-project-list">
              <For each={projects()}>
                {(project) =>
                  <article class="rest-project">
                    <div class="rest-project-heading">
                      <div>
                        <strong>{project.title}</strong>
                        <Show when={Number(project.progress) >= Number(project.complexity)}>
                          <span>{i18n().completed}</span>
                        </Show>
                      </div>
                      <span>{project.progress} / {project.complexity}</span>
                    </div>
                    <div class="rest-project-track" aria-hidden="true">
                      <span style={{ width: `${Math.min(100, (Number(project.progress) / Math.max(1, Number(project.complexity))) * 100)}%` }} />
                    </div>
                    <Show when={project.markdown_description}>
                      <div class="rest-project-description" innerHTML={project.markdown_description} /> {/* eslint-disable-line solid/no-innerhtml */}
                    </Show>
                    <div class="rest-project-actions">
                      <Button size="small" variant="ghost" onClick={() => editProject(project)}>{i18n().editProject}</Button>
                      <Button size="small" variant="danger" onClick={() => removeProject(project.id)}>{i18n().confirmDelete}</Button>
                    </div>
                  </article>
                }
              </For>
            </div>
          </Show>
        </Show>
      </section>
    </div>
  );
};
