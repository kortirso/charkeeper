import { createMemo, createSignal, createEffect, Switch, Match, Show, For } from 'solid-js';
import { createWindowSize } from '@solid-primitives/resize-observer';
import { DragDropProvider } from '@dnd-kit/solid';

import {
  ContentLayout, NewCharacterForm, Pathfinder2, Daggerheart, Dnd5, Dnd2024, Fallout, Dc20, Nimble, Cosmere, Cthulhu7, Fate
} from '../layouts';
import { Button, createRoll, createSheet, LayoutNavButtonSortable } from '../components';
import { useAppLocale, useAppState } from '../context';
import { DiceIcon } from '../assets';
import { localize, apiRequest, options } from '../helpers';
import dnd5Config from '../data/dnd5.json';
import dc20Config from '../data/dc20.json';
import falloutConfig from '../data/fallout.json';
import nimbleConfig from '../data/nimble.json';

const TRANSLATION = {
  en: {
    closeRoll: 'Close roll panel',
    createCharacter: 'Create character',
    customRoll: 'Dice',
    noCharacters: 'You do not have any characters yet. Create one to start playing.',
    moreCharacters: 'You can create more characters without any limitations.',
    level: 'Level'
  },
  ru: {
    closeRoll: 'Закрыть панель броска',
    createCharacter: 'Создать персонажа',
    customRoll: 'Кубы',
    noCharacters: 'У вас пока нет персонажей. Создайте первого, чтобы начать игру.',
    moreCharacters: 'Вы можете добавить еще персонажей без каких-либо ограничений.',
    level: 'Уровень'
  },
  es: {
    closeRoll: 'Cerrar panel de tirada',
    createCharacter: 'Crear personaje',
    customRoll: 'Dados',
    noCharacters: 'Todavía no tienes personajes. Crea uno para empezar a jugar.',
    moreCharacters: 'Puedes crear más personajes sin ninguna limitación.',
    level: 'Nivel'
  }
}

export const fetchCharactersRequest = async (accessToken) => {
  return await apiRequest({
    url: '/frontend/characters.json',
    options: options('GET', accessToken)
  });
}

export const createReorderRequest = async (accessToken, payload) => {
  return await apiRequest({
    url: '/frontend/characters/reorder.json',
    options: options('POST', accessToken, payload)
  });
}

export const CharactersLayout = (props) => {
  const [characters, setCharacters] = createSignal(undefined);
  const [currentCharacter, setCurrentCharacter] = createSignal(null);

  const size = createWindowSize();
  const [locale] = useAppLocale();
  const [appState] = useAppState();
  const { openRoll, Roll } = createRoll();
  const { Sheet, openSheet, closeSheet } = createSheet();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  createEffect(() => {
    if (currentCharacter()) return;
    if (characters() !== undefined) return;

    const fetchCharacters = async () => await fetchCharactersRequest(appState.accessToken);

    Promise.all([fetchCharacters()]).then(
      ([charactersData]) => {
        setCharacters(charactersData.characters);
      }
    );
  });

  const reorderCharacters = (event) => {
    if (event.canceled) return;

    const { initialIndex, index } = event.operation.source;
    if (initialIndex === index) return;
    if (!characters()?.[initialIndex] || !characters()[index]) return;

    const reorderedCharacters = [...characters()];

    // удаляет перемещаемый элемент с начальной позиции
    const [movedCharacter] = reorderedCharacters.splice(initialIndex, 1);
    // добавляет перемещаемый элемент на конечную позицию
    reorderedCharacters.splice(index, 0, movedCharacter);

    setCharacters(reorderedCharacters);

    createReorderRequest(appState.accessToken, {
      character_ids: reorderedCharacters.map((character) => character.id)
    });
  }

  const description = (character) => {
    if (character.provider === 'dnd5') {
      const race = dnd5Config.races[character.race];
      const name = race?.subraces?.[character.subrace]?.name || race?.name;
      return name ? localize(name, locale()) : undefined;
    }
    if (character.provider === 'dnd2024') return character.legacy ? character.names?.legacy_name : character.names?.species_name;
    if (character.provider === 'pathfinder2') return character.names.race_name;
    if (character.provider === 'daggerheart') return character.names.ancestry_name;
    if (character.provider === 'fallout') {
      const name = falloutConfig.origins[character.origin]?.name;
      return name ? localize(name, locale()) : undefined;
    }
    if (character.provider === 'dc20') {
      return character.ancestries?.map((ancestry) => dc20Config.ancestries[ancestry]?.name)
        .filter(Boolean).map((name) => localize(name, locale())).join(' · ');
    }
    if (['nimble', 'cosmere'].includes(character.provider)) return character.names?.ancestry_name;
  };

  const additional = (character) => {
    let classNames = [];

    if (character.provider === 'dnd5') {
      classNames = Object.keys(character.classes || {}).map((item) => dnd5Config.classes[item]?.name)
        .filter(Boolean).map((name) => localize(name, locale()));
    }
    if (character.provider === 'dnd2024') classNames = character.names?.class_names || [];
    if (character.provider === 'pathfinder2') {
      classNames = [character.names.class_name];
    }
    if (character.provider === 'daggerheart') {
      classNames = Object.keys(character.names.subclass_names);
    }
    if (character.provider === 'dc20') classNames = [dc20Config.classes[character.main_class]?.name].filter(Boolean).map((name) => localize(name, locale()));
    if (character.provider === 'nimble') classNames = [nimbleConfig.classes[character.main_class]?.name].filter(Boolean).map((name) => localize(name, locale()));
    if (character.provider === 'cosmere') classNames = [character.names?.setting_name];

    return [...classNames, character.level && `${i18n().level} ${character.level}`].filter(Boolean).join(' · ');
  };

  const addCharacter = (character) => {
    setCharacters([character, ...characters()]);
    closeSheet();
  }

  const updateCharacterHead = (updatedCharacter) => {
    const update = (character) => character && character.id === updatedCharacter.id
      ? { ...character, name: updatedCharacter.name, avatar: updatedCharacter.avatar, level: updatedCharacter.level ?? character.level }
      : character;

    setCharacters((items) => items.map(update));
    setCurrentCharacter((character) => update(character));
  };

  const openCustomRoll = () => {
    openRoll({
      provider: 'header',
      systemProvider: currentCharacter()?.provider,
      title: i18n().customRoll
    });
  };

  return (
    <ContentLayout
      currentTab="characters"
      onChangeTab={props.onChangeTab}
      onSelectItem={setCurrentCharacter}
      onCreateItem={openSheet}
      collection={characters()}
      selectedId={currentCharacter()?.id}
      headerActions={
        <button
          type="button"
          class="content-header-roll-trigger"
          aria-label={i18n().customRoll}
          title={i18n().customRoll}
          onClick={openCustomRoll}
        >
          <DiceIcon type="D20" size={20} />
          <span>{i18n().customRoll}</span>
        </button>
      }
    >
      <div id="content-body">
        <Switch>
          <Match when={characters() && characters().length === 0}>
            <Show when={size.width >= 1280}>
              <div id="content-body-left">
                <div class="collection-empty-state">
                  <p class="collection-empty-state-text">{i18n().noCharacters}</p>
                  <Button onClick={openSheet}>{i18n().createCharacter}</Button>
                </div>
              </div>
            </Show>
            <div id="content-body-right">
              <Show when={size.width < 1280}>
                <div class="collection-empty-state">
                  <p class="collection-empty-state-text">{i18n().noCharacters}</p>
                  <Button onClick={openSheet}>{i18n().createCharacter}</Button>
                </div>
              </Show>
            </div>
          </Match>
          <Match when={characters() && !currentCharacter() && characters().length > 0}>
            <div id="content-body-left">
              <Show when={size.width < 1280}>
                <Button class="collection-create-action" onClick={openSheet}>{i18n().createCharacter}</Button>
              </Show>
              <DragDropProvider onDragEnd={reorderCharacters}>
                <For each={characters()}>
                  {(character, index) =>
                    <LayoutNavButtonSortable
                      draggable
                      bigTitle
                      id={character.id}
                      index={index()}
                      avatar={character.avatar}
                      title={character.name}
                      description={description(character)}
                      additional={additional(character)}
                      onClick={() => setCurrentCharacter(character)}
                    />
                  }
                </For>
              </DragDropProvider>
            </div>
            <Show when={size.width >= 1280}>
              <div id="content-body-right">
                <div class="collection-empty-state">
                  <p class="collection-empty-state-text">{i18n().moreCharacters}</p>
                  <Button onClick={openSheet}>{i18n().createCharacter}</Button>
                </div>
              </div>
            </Show>
          </Match>
          <Match when={currentCharacter()}>
            <Switch>
              <Match when={currentCharacter().provider === 'pathfinder2'}>
                <Pathfinder2 character={currentCharacter()} onCharacterUpdated={updateCharacterHead} />
              </Match>
              <Match when={currentCharacter().provider === 'daggerheart'}>
                <Daggerheart character={currentCharacter()} onCharacterUpdated={updateCharacterHead} />
              </Match>
              <Match when={currentCharacter().provider === 'dnd5'}>
                <Dnd5 character={currentCharacter()} onCharacterUpdated={updateCharacterHead} />
              </Match>
              <Match when={currentCharacter().provider === 'dnd2024'}>
                <Dnd2024 character={currentCharacter()} onCharacterUpdated={updateCharacterHead} />
              </Match>
              <Match when={currentCharacter().provider === 'fallout'}>
                <Fallout character={currentCharacter()} onCharacterUpdated={updateCharacterHead} />
              </Match>
              <Match when={currentCharacter().provider === 'dc20'}>
                <Dc20 character={currentCharacter()} onCharacterUpdated={updateCharacterHead} />
              </Match>
              <Match when={currentCharacter().provider === 'nimble'}>
                <Nimble character={currentCharacter()} onCharacterUpdated={updateCharacterHead} />
              </Match>
              <Match when={currentCharacter().provider === 'cosmere'}>
                <Cosmere character={currentCharacter()} onCharacterUpdated={updateCharacterHead} />
              </Match>
              <Match when={currentCharacter().provider === 'cthulhu7'}>
                <Cthulhu7 character={currentCharacter()} onCharacterUpdated={updateCharacterHead} />
              </Match>
              <Match when={currentCharacter().provider === 'fate'}>
                <Fate character={currentCharacter()} onCharacterUpdated={updateCharacterHead} />
              </Match>
            </Switch>
          </Match>
        </Switch>
        <Sheet title={i18n().createCharacter}>
          <NewCharacterForm onCancel={closeSheet} onAddCharacter={addCharacter} />
        </Sheet>
        <Roll character={currentCharacter()} closeLabel={i18n().closeRoll} />
      </div>
    </ContentLayout>
  );
}
