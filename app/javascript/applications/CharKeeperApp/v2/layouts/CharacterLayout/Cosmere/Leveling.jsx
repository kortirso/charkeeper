import { batch, createEffect, createMemo, createSignal, For, Show } from 'solid-js';

import { Close, Edit } from '../../../assets';
import { Button, Checkbox, Input, Select, TextArea } from '../../../components';
import { updateCharacterAttributesRequest } from '../../../components/substances/character/api';
import { fetchAvailableItemsRequest } from '../../../components/substances/equipment/api';
import { useAppLocale, useAppState } from '../../../context';
import { localize, performResponse } from '../../../helpers';
import { fetchHomebrewsRequest } from '../../CharactersLayout/api';
import {
  createCosmereTalentRequest, fetchCosmereTalentsRequest, removeCosmereTalentRequest
} from './api';

const TRANSLATION = {
  en: {
    activePaths: 'Show active paths only',
    addExpertise: 'Add custom expertise',
    armor: 'Armor',
    cancel: 'Cancel',
    confirmLevel: 'Confirm level {{level}}',
    culture: 'Culture',
    custom: 'Custom expertises',
    deleteExpertise: 'Delete expertise',
    description: 'Description',
    editExpertise: 'Edit expertise',
    expertiseName: 'Name',
    expertises: 'Expertises',
    investedArts: 'Invested powers',
    investedPaths: 'Invested paths',
    level: 'Current level',
    levelUp: 'Advance to level {{level}}',
    loading: 'Loading advancement options…',
    nested: 'Remove selected dependent talents first.',
    noPaths: 'No paths match these filters.',
    paths: 'Paths',
    racial: 'Ancestry',
    save: 'Save',
    setting: 'Limit options to the character setting',
    showDescriptions: 'Show talent descriptions',
    talentPoints: 'Selected / talent points',
    talents: 'Talents',
    unlimitedHint: 'The talent point count is informational and does not limit selection.',
    weapon: 'Weapon'
  },
  ru: {
    activePaths: 'Показывать только активные пути',
    addExpertise: 'Добавить свою компетенцию',
    armor: 'Доспехи',
    cancel: 'Отмена',
    confirmLevel: 'Подтвердить {{level}} уровень',
    culture: 'Культура',
    custom: 'Свои компетенции',
    deleteExpertise: 'Удалить компетенцию',
    description: 'Описание',
    editExpertise: 'Изменить компетенцию',
    expertiseName: 'Название',
    expertises: 'Компетенции',
    investedArts: 'Инвестированные силы',
    investedPaths: 'Инвестированные пути',
    level: 'Текущий уровень',
    levelUp: 'Повысить до {{level}} уровня',
    loading: 'Загружаем варианты развития…',
    nested: 'Сначала удалите выбранные зависимые таланты.',
    noPaths: 'Нет путей, подходящих под выбранные фильтры.',
    paths: 'Простые пути',
    racial: 'Расовые',
    save: 'Сохранить',
    setting: 'Ограничить варианты сеттингом персонажа',
    showDescriptions: 'Показывать описания талантов',
    talentPoints: 'Выбрано / очков талантов',
    talents: 'Таланты',
    unlimitedHint: 'Счётчик очков носит справочный характер и не ограничивает выбор.',
    weapon: 'Оружие'
  },
  es: {
    activePaths: 'Mostrar solo sendas activas',
    addExpertise: 'Añadir pericia personalizada',
    armor: 'Armadura',
    cancel: 'Cancelar',
    confirmLevel: 'Confirmar nivel {{level}}',
    culture: 'Cultura',
    custom: 'Pericias personalizadas',
    deleteExpertise: 'Eliminar pericia',
    description: 'Descripción',
    editExpertise: 'Editar pericia',
    expertiseName: 'Nombre',
    expertises: 'Pericias',
    investedArts: 'Poderes investidos',
    investedPaths: 'Sendas investidas',
    level: 'Nivel actual',
    levelUp: 'Subir al nivel {{level}}',
    loading: 'Cargando opciones de avance…',
    nested: 'Elimina primero los talentos dependientes seleccionados.',
    noPaths: 'Ninguna senda coincide con estos filtros.',
    paths: 'Sendas',
    racial: 'Linaje',
    save: 'Guardar',
    setting: 'Limitar las opciones a la ambientación del personaje',
    showDescriptions: 'Mostrar descripciones de talentos',
    talentPoints: 'Seleccionados / puntos de talento',
    talents: 'Talentos',
    unlimitedHint: 'El contador de puntos es informativo y no limita la selección.',
    weapon: 'Arma'
  }
};

const replace = (value, variables) => Object.entries(variables).reduce(
  (result, [key, replacement]) => result.replace(`{{${key}}}`, replacement), value
);

const containsSelected = (feat) => feat.selected || (feat.feats || []).some(containsSelected);
const selectedChildren = (feat) => (feat.feats || []).some(containsSelected);
const pathSelectedCount = (path) => (path.feats || []).reduce((total, feat) => {
  const count = (item) => Number(item.selected) + (item.feats || []).reduce((sum, child) => sum + count(child), 0);
  return total + count(feat);
}, 0);

export const CosmereLeveling = (props) => {
  const [items, setItems] = createSignal();
  const [homebrews, setHomebrews] = createSignal();
  const [talents, setTalents] = createSignal();
  const [selectedCount, setSelectedCount] = createSignal(0);
  const [showActive, setShowActive] = createSignal(true);
  const [limitSetting, setLimitSetting] = createSignal(true);
  const [showDescriptions, setShowDescriptions] = createSignal(false);
  const [pending, setPending] = createSignal();
  const [armed, setArmed] = createSignal(false);
  const [warning, setWarning] = createSignal('');
  const [editingExpertise, setEditingExpertise] = createSignal(false);
  const [expertiseIndex, setExpertiseIndex] = createSignal();
  const [expertiseName, setExpertiseName] = createSignal('');
  const [expertiseDescription, setExpertiseDescription] = createSignal('');

  const [appState] = useAppState();
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const loading = createMemo(() => !items() || !homebrews() || !talents());

  const loadTalents = async () => {
    const result = await fetchCosmereTalentsRequest(appState.accessToken, props.character.id);
    if (!result.feats) return;

    batch(() => {
      setTalents(result.feats);
      setSelectedCount(result.selected_talents_count || 0);
    });
  };

  createEffect(() => {
    props.character.id;
    Promise.all([
      fetchAvailableItemsRequest(appState.accessToken, 'cosmere'),
      fetchHomebrewsRequest(appState.accessToken),
      fetchCosmereTalentsRequest(appState.accessToken, props.character.id)
    ]).then(([itemsResult, homebrewsResult, talentsResult]) => batch(() => {
      setItems((itemsResult.items || []).filter((item) => ['weapon', 'armor'].includes(item.kind)));
      setHomebrews(homebrewsResult);
      setTalents(talentsResult.feats || {});
      setSelectedCount(talentsResult.selected_talents_count || 0);
    }));
  });

  const allowedBySetting = (values) => {
    if (!limitSetting()) return true;
    if (values.only?.length && !values.only.includes(props.character.setting)) return false;
    if (values.except?.includes(props.character.setting)) return false;

    return true;
  };

  const expertiseOptions = (kind) => Object.fromEntries(
    (items() || [])
      .filter((item) => item.kind === kind)
      .filter((item) => props.character.expertises[kind].includes(item.slug) || allowedBySetting(item.info || {}))
      .sort((left, right) => left.name.localeCompare(right.name))
      .map((item) => [item.slug, item.name])
  );

  const cultureOptions = createMemo(() => Object.fromEntries(
    Object.entries(homebrews()?.cosmere?.cultures || {})
      .filter(([slug, values]) => props.character.expertises.culture.includes(slug) || allowedBySetting(values))
      .sort(([, left], [, right]) => localize(left.name, locale()).localeCompare(localize(right.name, locale())))
      .map(([slug, values]) => [slug, localize(values.name, locale())])
  ));

  const updateCharacter = async (payload, action, onSuccess) => {
    if (pending()) return;

    setPending(action);
    const result = await updateCharacterAttributesRequest(appState.accessToken, 'cosmere', props.character.id, payload);
    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        props.onReplaceCharacter(result.character);
        onSuccess?.();
      }
    );
    setPending();
  };

  const changeExpertises = (kind, values) => updateCharacter({
    expertises: { ...props.character.expertises, [kind]: values }
  }, `expertise-${kind}`);

  const resetExpertiseForm = () => batch(() => {
    setEditingExpertise(false);
    setExpertiseIndex();
    setExpertiseName('');
    setExpertiseDescription('');
  });

  const editExpertise = (expertise, index) => batch(() => {
    setEditingExpertise(true);
    setExpertiseIndex(index);
    setExpertiseName(expertise.name);
    setExpertiseDescription(expertise.desc);
  });

  const saveExpertise = (event) => {
    event.preventDefault();
    if (!expertiseName().trim() || !expertiseDescription().trim()) return;

    const value = { name: expertiseName().trim(), desc: expertiseDescription().trim() };
    const customExpertises = expertiseIndex() === undefined
      ? [...props.character.custom_expertises, value]
      : props.character.custom_expertises.map((item, index) => index === expertiseIndex() ? value : item);
    updateCharacter({ custom_expertises: customExpertises }, 'custom-expertise', resetExpertiseForm);
  };

  const removeExpertise = (index) => updateCharacter({
    custom_expertises: props.character.custom_expertises.filter((_, itemIndex) => itemIndex !== index)
  }, 'custom-expertise', resetExpertiseForm);

  const toggleTalent = async (feat) => {
    if (pending()) return;
    if (feat.selected && selectedChildren(feat)) {
      setWarning(i18n().nested);
      return;
    }

    setWarning('');
    setPending(`talent-${feat.id}`);
    const result = feat.selected
      ? await removeCosmereTalentRequest(appState.accessToken, props.character.id, feat.id)
      : await createCosmereTalentRequest(appState.accessToken, props.character.id, feat.id);
    performResponse(
      result,
      async function() { // eslint-disable-line solid/reactivity
        await Promise.all([props.onReloadCharacter(), loadTalents()]);
      }
    );
    setPending();
  };

  const levelUp = async () => {
    if (pending()) return;
    if (!armed()) {
      setArmed(true);
      return;
    }

    updateCharacter({ level: props.character.level + 1 }, 'level', () => setArmed(false));
  };

  const pathVisible = (path) => showActive()
    ? (path.feats || []).some(containsSelected)
    : allowedBySetting(path);

  const featVisible = (feat) => feat.selected || allowedBySetting(feat);

  const renderTalent = (feat) => (
    <Show when={featVisible(feat)}>
      <article class="cosmere-talent">
        <Checkbox
          checked={feat.selected}
          disabled={Boolean(pending())}
          label={feat.title}
          onChange={() => toggleTalent(feat)}
        />
        <Show when={showDescriptions()}>
          <div class="cosmere-talent-description markdown-content" innerHTML={feat.description} />{/* eslint-disable-line solid/no-innerhtml */}
        </Show>
        <Show when={(feat.feats || []).some(featVisible)}>
          <div class="cosmere-talent-children">
            <For each={feat.feats || []}>{renderTalent}</For>
          </div>
        </Show>
      </article>
    </Show>
  );

  const renderPath = (path) => (
    <Show when={pathVisible(path)}>
      <details class="cosmere-talent-path" open={(path.feats || []).some(containsSelected)}>
        <summary>
          <span>{path.name}</span>
          <Show when={pathSelectedCount(path) > 0}><strong>{pathSelectedCount(path)}</strong></Show>
        </summary>
        <div class="cosmere-talent-path-content">
          <For each={path.feats || []}>{renderTalent}</For>
        </div>
      </details>
    </Show>
  );

  const groupHasVisiblePaths = (paths) => (paths || []).some(pathVisible);

  return (
    <div class="cosmere-leveling" aria-busy={loading()}>
      <div class="leveling-summary">
        <div><span>{i18n().level}</span><strong>{props.character.level}</strong></div>
        <div classList={{ warning: selectedCount() > props.character.talent_points }}>
          <span>{i18n().talentPoints}</span>
          <strong>{selectedCount()} / {props.character.talent_points}</strong>
        </div>
      </div>
      <Button disabled={Boolean(pending())} onClick={levelUp}>
        {replace(armed() ? i18n().confirmLevel : i18n().levelUp, { level: props.character.level + 1 })}
      </Button>
      <Show when={!loading()} fallback={<p class="loading">{i18n().loading}</p>}>
        <section class="cosmere-leveling-section">
          <h3>{i18n().expertises}</h3>
          <Checkbox checked={limitSetting()} label={i18n().setting} onChange={setLimitSetting} />
          <div class="cosmere-expertise-selects">
            <Select
              multiple
              searchable
              disabled={Boolean(pending())}
              label={i18n().weapon}
              options={expertiseOptions('weapon')}
              value={props.character.expertises.weapon}
              onChange={(values) => changeExpertises('weapon', values)}
            />
            <Select
              multiple
              searchable
              disabled={Boolean(pending())}
              label={i18n().armor}
              options={expertiseOptions('armor')}
              value={props.character.expertises.armor}
              onChange={(values) => changeExpertises('armor', values)}
            />
            <Select
              multiple
              searchable
              disabled={Boolean(pending())}
              label={i18n().culture}
              options={cultureOptions()}
              value={props.character.expertises.culture}
              onChange={(values) => changeExpertises('culture', values)}
            />
          </div>
          <div class="cosmere-custom-expertises">
            <div class="character-section-heading">
              <h4>{i18n().custom}</h4>
              <Show when={!editingExpertise()}>
                <Button size="small" variant="secondary" onClick={() => setEditingExpertise(true)}>{i18n().addExpertise}</Button>
              </Show>
            </div>
            <For each={props.character.custom_expertises || []}>
              {(expertise, index) =>
                <article class="cosmere-custom-expertise">
                  <div><strong>{expertise.name}</strong><p>{expertise.desc}</p></div>
                  <div class="cosmere-custom-expertise-actions">
                    <Button size="small" variant="ghost" aria-label={i18n().editExpertise} onClick={() => editExpertise(expertise, index())}><Edit size={16} /></Button>
                    <Button size="small" variant="danger" aria-label={i18n().deleteExpertise} onClick={() => removeExpertise(index())}><Close size={16} /></Button>
                  </div>
                </article>
              }
            </For>
            <Show when={editingExpertise()}>
              <form class="cosmere-expertise-form" onSubmit={saveExpertise}>
                <Input required maxlength="50" label={i18n().expertiseName} value={expertiseName()} onInput={setExpertiseName} />
                <TextArea required maxlength="500" rows="4" label={i18n().description} value={expertiseDescription()} onInput={setExpertiseDescription} />
                <div class="cosmere-expertise-form-actions">
                  <Button variant="ghost" onClick={resetExpertiseForm}>{i18n().cancel}</Button>
                  <Button type="submit" disabled={Boolean(pending()) || !expertiseName().trim() || !expertiseDescription().trim()}>{i18n().save}</Button>
                </div>
              </form>
            </Show>
          </div>
        </section>
        <section class="cosmere-leveling-section">
          <div class="cosmere-talents-heading">
            <div><h3>{i18n().talents}</h3><p>{i18n().unlimitedHint}</p></div>
          </div>
          <div class="cosmere-talent-filters">
            <Checkbox checked={showActive()} label={i18n().activePaths} onChange={setShowActive} />
            <Checkbox checked={showDescriptions()} label={i18n().showDescriptions} onChange={setShowDescriptions} />
          </div>
          <Show when={warning()}><p class="leveling-warning">{warning()}</p></Show>
          <div class="cosmere-talent-groups">
            <Show when={talents().ancestry && (!showActive() || containsSelected(talents().ancestry.feats))}>
              <section class="cosmere-talent-group">
                <h4>{i18n().racial}</h4>
                {renderPath({ name: talents().ancestry.name, feats: [talents().ancestry.feats] })}
              </section>
            </Show>
            <For each={[
              ['paths', i18n().paths],
              ['invested_paths', i18n().investedPaths],
              ['invested_arts', i18n().investedArts]
            ]}>
              {([key, label]) =>
                <Show when={groupHasVisiblePaths(talents()[key])}>
                  <section class="cosmere-talent-group">
                    <h4>{label}</h4>
                    <For each={talents()[key] || []}>{renderPath}</For>
                  </section>
                </Show>
              }
            </For>
            <Show when={![talents().ancestry, talents().paths, talents().invested_paths, talents().invested_arts]
              .some((value) => Array.isArray(value) ? groupHasVisiblePaths(value) : value && (!showActive() || containsSelected(value.feats)))}>
              <p class="empty-state">{i18n().noPaths}</p>
            </Show>
          </div>
        </section>
      </Show>
    </div>
  );
};
