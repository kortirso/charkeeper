import { batch, createMemo, createSignal, For, onMount, Show } from 'solid-js';

import { Close } from '../../../assets';
import { Button, Select, TextArea } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import config from '../../../data/daggerheart.json';
import { localize, performResponse, translate } from '../../../helpers';
import { fetchHomebrewsRequest } from '../../CharactersLayout/api';
import { updateCharacterAttributesRequest } from '../../../components/substances/character/api';

const TRANSLATION = {
  en: {
    addScar: 'Add scar',
    cancel: 'Cancel',
    community: 'Community',
    deleteScar: 'Delete scar',
    emptyScars: 'No scars.',
    naturalForm: 'Natural form',
    saveScar: 'Add',
    scarDescription: 'Scar description',
    scarHint: 'Each scar automatically reduces maximum Hope by 1.',
    scars: 'Scars',
    transformation: 'Transformation'
  },
  ru: {
    addScar: 'Добавить шрам',
    cancel: 'Отмена',
    community: 'Общество',
    deleteScar: 'Удалить шрам',
    emptyScars: 'Шрамов нет.',
    naturalForm: 'Естественная форма',
    saveScar: 'Добавить',
    scarDescription: 'Описание шрама',
    scarHint: 'Каждый шрам автоматически уменьшает максимум Надежды на 1.',
    scars: 'Шрамы',
    transformation: 'Трансформация'
  },
  es: {
    addScar: 'Añadir cicatriz',
    cancel: 'Cancelar',
    community: 'Comunidad',
    deleteScar: 'Eliminar cicatriz',
    emptyScars: 'No hay cicatrices.',
    naturalForm: 'Forma natural',
    saveScar: 'Añadir',
    scarDescription: 'Descripción de la cicatriz',
    scarHint: 'Cada cicatriz reduce automáticamente la Esperanza máxima en 1.',
    scars: 'Cicatrices',
    transformation: 'Transformación'
  }
};

export const DaggerheartSettings = (props) => {
  const [addingScar, setAddingScar] = createSignal(false);
  const [homebrews, setHomebrews] = createSignal();
  const [scarName, setScarName] = createSignal('');
  const [savingCommunity, setSavingCommunity] = createSignal(false);
  const [savingScars, setSavingScars] = createSignal(false);
  const [savingTransformation, setSavingTransformation] = createSignal(false);

  const [appState] = useAppState();
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));
  const scars = () => props.character.scars || [];
  const transformations = () => props.character.transformations || {};

  const currentLocale = createMemo(() => {
    const providerLocale = appState.providerLocales.daggerheart;
    return providerLocale?.includes(`${locale()}-`) ? providerLocale : locale();
  });

  const communityOptions = createMemo(() => {
    const communities = {
      ...config.communities,
      ...(homebrews()?.daggerheart?.communities || {})
    };
    const options = translate(communities, currentLocale(), true);

    if (props.character.community && !options[props.character.community]) {
      return {
        [props.character.community]: props.character.names?.community_name || props.character.community,
        ...options
      };
    }

    return options;
  });

  const transformationOptions = createMemo(() => Object.fromEntries([
    ['none', i18n().naturalForm],
    ...Object.entries(transformations()).map(([slug, values]) => [slug, localize(values.name, locale())])
  ]));

  onMount(() => {
    fetchHomebrewsRequest(appState.accessToken).then((result) => setHomebrews(result));
  });

  const closeScarForm = () => batch(() => {
    setAddingScar(false);
    setScarName('');
  });

  const changeCommunity = async (community) => {
    if (community === props.character.community || savingCommunity()) return;

    setSavingCommunity(true);
    const result = await updateCharacterAttributesRequest(
      appState.accessToken,
      'daggerheart',
      props.character.id,
      { community }
    );

    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        props.onReplaceCharacter(result.character);
        setSavingCommunity(false);
      },
      function() {
        setSavingCommunity(false);
      }
    );
  };

  const changeTransformation = async (value) => {
    const transformation = value === 'none' ? null : value;
    if (transformation === props.character.transformation || savingTransformation()) return;

    setSavingTransformation(true);
    const result = await updateCharacterAttributesRequest(
      appState.accessToken,
      'daggerheart',
      props.character.id,
      { transformation }
    );

    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        props.onReplaceCharacter(result.character);
        setSavingTransformation(false);
      },
      function() {
        setSavingTransformation(false);
      }
    );
  };

  const updateScars = async (values, onSuccess) => {
    if (savingScars()) return;

    setSavingScars(true);
    const result = await updateCharacterAttributesRequest(
      appState.accessToken,
      'daggerheart',
      props.character.id,
      { scars: values }
    );

    performResponse(
      result,
      async function() { // eslint-disable-line solid/reactivity
        onSuccess?.();
        await props.onReloadCharacter();
        setSavingScars(false);
      },
      function() {
        setSavingScars(false);
      }
    );
  };

  const addScar = () => {
    const name = scarName().trim();
    if (!name) return;

    const id = scars().reduce((maximum, scar) => Math.max(maximum, scar.id), 0) + 1;
    updateScars([...scars(), { id, name }], closeScarForm);
  };

  const removeScar = (scarId) => updateScars(scars().filter((scar) => scar.id !== scarId));

  return (
    <div class="daggerheart-settings">
      <Select
        disabled={savingCommunity() || homebrews() === undefined}
        label={i18n().community}
        options={communityOptions()}
        value={props.character.community}
        onChange={changeCommunity}
      />

      <Show when={Object.keys(transformations()).length > 0}>
        <Select
          disabled={savingTransformation()}
          label={i18n().transformation}
          options={transformationOptions()}
          value={props.character.transformation || 'none'}
          onChange={changeTransformation}
        />
      </Show>

      <section class="daggerheart-settings-section">
        <div class="character-stat-heading">
          <div>
            <h2>{i18n().scars}</h2>
            <span class="character-stat-heading-hint">{i18n().scarHint}</span>
          </div>
          <Show when={!addingScar()}>
            <Button size="small" variant="secondary" onClick={() => setAddingScar(true)}>{i18n().addScar}</Button>
          </Show>
        </div>

        <Show when={addingScar()}>
          <div class="daggerheart-scar-form">
            <TextArea
              label={i18n().scarDescription}
              maxlength="500"
              rows="3"
              value={scarName()}
              onInput={setScarName}
            />
            <div class="form-actions">
              <Button size="small" variant="ghost" disabled={savingScars()} onClick={closeScarForm}>{i18n().cancel}</Button>
              <Button size="small" disabled={!scarName().trim() || savingScars()} onClick={addScar}>{i18n().saveScar}</Button>
            </div>
          </div>
        </Show>

        <Show when={scars().length > 0} fallback={<p class="empty-state">{i18n().emptyScars}</p>}>
          <div class="daggerheart-scars">
            <For each={scars()}>
              {(scar) =>
                <article class="daggerheart-scar">
                  <p>{scar.name}</p>
                  <button
                    type="button"
                    aria-label={i18n().deleteScar}
                    title={i18n().deleteScar}
                    disabled={savingScars()}
                    onClick={() => removeScar(scar.id)}
                  ><Close size={20} /></button>
                </article>
              }
            </For>
          </div>
        </Show>
      </section>
    </div>
  );
};
