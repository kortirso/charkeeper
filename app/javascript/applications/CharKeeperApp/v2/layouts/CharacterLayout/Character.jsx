import { createEffect, createMemo, createSignal, For, Show, batch } from 'solid-js';
import { Dynamic } from 'solid-js/web';
import { createWindowSize } from '@solid-primitives/resize-observer';

import { CharacterSettings, createRoll, createSheet } from '../../components';
import { useAppLocale, useAppState } from '../../context';
import { localize, apiRequest, options, performResponse } from '../../helpers';

const TRANSLATION = {
  en: {
    general: 'General',
    settings: 'Character settings',
    close: 'Close roll panel',
    closeSettings: 'Close character settings',
    closeLeveling: 'Close level up',
    leveling: 'Level up',
    loading: 'Loading character…',
    loadError: 'Could not load character data.'
  },
  ru: {
    general: 'Общее',
    settings: 'Настройки персонажа',
    close: 'Закрыть панель броска',
    closeSettings: 'Закрыть настройки персонажа',
    closeLeveling: 'Закрыть повышение уровня',
    leveling: 'Повышение уровня',
    loading: 'Загружаем персонажа…',
    loadError: 'Не удалось загрузить данные персонажа.'
  },
  es: {
    general: 'General',
    settings: 'Configuración del personaje',
    close: 'Cerrar panel de tirada',
    closeSettings: 'Cerrar configuración del personaje',
    closeLeveling: 'Cerrar subida de nivel',
    leveling: 'Subir de nivel',
    loading: 'Cargando personaje…',
    loadError: 'No se pudieron cargar los datos del personaje.'
  }
}

export const fetchCharacterRequest = async (accessToken, id) => {
  return await apiRequest({
    url: `/frontend/characters/${id}.json`,
    options: options('GET', accessToken)
  });
}

export const Character = (props) => {
  const [character, setCharacter] = createSignal(undefined);
  const [requestedTab, setRequestedTab] = createSignal('general');

  const size = createWindowSize();
  const [locale] = useAppLocale();
  const [appState] = useAppState();
  const { openRoll, Roll } = createRoll();
  const { isOpen: settingsOpen, openSheet: openSettings, closeSheet: closeSettings, Sheet: SettingsSheet } = createSheet();
  const { isOpen: levelingOpen, openSheet: openLeveling, closeSheet: closeLeveling, Sheet: LevelingSheet } = createSheet();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const isDesktop = () => size.width >= 1280;

  const availableTabs = createMemo(() => {
    const currentCharacter = character();
    return props.tabs.filter((tab) => !tab.when || tab.when(currentCharacter));
  });
  const visibleTabs = createMemo(() => isDesktop()
    ? availableTabs().filter((tab) => tab.id !== 'general')
    : availableTabs());
  const activeTab = () => isDesktop() && character() && requestedTab() === 'general'
    ? visibleTabs()[0]?.id
    : requestedTab();
  const selectedTab = createMemo(() => availableTabs().find((tab) => tab.id === activeTab()));

  createEffect(() => {
    if (!props.character?.id) return;
    if (character() && props.character?.id === character().id) return;

    fetchCharacterRequest(appState.accessToken, props.character.id).then((data) => { // eslint-disable-line solid/reactivity
      batch(() => {
        if (data.character) setCharacter(data.character);
        setRequestedTab(isDesktop() ? availableTabs()[1]?.id : 'general');
      });
    });
  });

  const reloadCharacter = async () => {
    const result = await fetchCharacterRequest(appState.accessToken, character().id);
    performResponse(
      result,
      function() {
        setCharacter(result.character)
      }
    );
  }

  const renderGeneral = (avatar) => (
    <Show when={character()} fallback={<div class="loading">{i18n().loading}</div>}>
      <Dynamic
        component={availableTabs()[0].component}
        character={character()}
        avatar={character()?.avatar || avatar}
        onOpenRoll={openRoll}
        onOpenSettings={openSettings}
        onOpenLeveling={props.levelingComponent ? openLeveling : undefined}
        onReloadCharacter={reloadCharacter}
        onReplaceCharacter={setCharacter}
      />
    </Show>
  );

  const saveSettings = (updatedCharacter) => {
    batch(() => {
      setCharacter(updatedCharacter);
      closeSettings();
    });
    props.onCharacterUpdated?.(updatedCharacter);
  };

  return (
    <>
      <Show when={isDesktop()}>
        <div id="content-body-left" class="character-general-pane">{renderGeneral(props.character?.avatar)}</div>
      </Show>
      <div id="content-body-right" class="character-workspace">
        <nav class="character-tabs" aria-label={i18n().general}>
          <For each={visibleTabs()}>
            {(tab) =>
              <button type="button" class="character-tab" classList={{ active: activeTab() === tab.id }} onClick={() => setRequestedTab(tab.id)}>
                {tab.label}
              </button>
            }
          </For>
        </nav>
        <div class="character-tab-content" classList={{ 'character-general-pane': !isDesktop() && activeTab() === 'general' }}>
          <Show
            when={activeTab() === 'general'}
            fallback={
              <Show when={selectedTab()?.component}>
                <Dynamic
                  component={selectedTab().component}
                  character={character()}
                  onReloadCharacter={reloadCharacter}
                  onOpenRoll={openRoll}
                  onReplaceCharacter={setCharacter}
                  {...selectedTab().props}
                />
              </Show>
            }
          >
            <Show when={!isDesktop()}>{renderGeneral(props.character?.avatar)}</Show>
          </Show>
        </div>
      </div>
      <SettingsSheet title={i18n().settings} closeLabel={i18n().closeSettings}>
        <Show when={settingsOpen() && character()}>
          <CharacterSettings character={character()} onCancel={closeSettings} onSaved={saveSettings}>
            <Show when={props.settingsComponent}>
              <Dynamic
                component={props.settingsComponent}
                character={character()}
                onReloadCharacter={reloadCharacter}
                onReplaceCharacter={setCharacter}
              />
            </Show>
          </CharacterSettings>
        </Show>
      </SettingsSheet>
      <LevelingSheet title={i18n().leveling} closeLabel={i18n().closeLeveling} class="leveling-sheet">
        <Show when={levelingOpen() && character() && props.levelingComponent}>
          <Dynamic
            component={props.levelingComponent}
            character={character()}
            onClose={closeLeveling}
            onReloadCharacter={reloadCharacter}
            onReplaceCharacter={setCharacter}
            onCharacterUpdated={props.onCharacterUpdated}
          />
        </Show>
      </LevelingSheet>
      <Roll character={character()} closeLabel={i18n().close} />
    </>
  );
}
