import { createMemo, createSignal, createEffect, Switch, Match, Show, For } from 'solid-js';
import { createWindowSize } from '@solid-primitives/resize-observer';
import { DragDropProvider } from '@dnd-kit/solid';

import { ContentLayout, NewCharacterForm, Pathfinder2, Daggerheart } from '../layouts';
import { Button, createRoll, createSheet, LayoutNavButtonSortable } from '../components';
import { useAppLocale, useAppState } from '../context';
import { DiceIcon } from '../assets';
import { localize, apiRequest, options } from '../helpers';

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
    if (character.provider === 'pathfinder2') return character.names.race_name;
    if (character.provider === 'daggerheart') return character.names.ancestry_name;
  };

  const additional = (character) => {
    if (character.provider === 'pathfinder2') {
      return [character.names.class_name, `${i18n().level} ${character.level}`].filter(Boolean).join(' · ');
    }
    if (character.provider === 'daggerheart') {
      return [...Object.keys(character.names.subclass_names), `${i18n().level} ${character.level}`].filter(Boolean).join(' · ');
    }
  };

  const addCharacter = (character) => {
    setCharacters([character, ...characters()]);
    closeSheet();
  }

  const openCustomRoll = () => {
    if (currentCharacter()?.provider === 'daggerheart') {
      openRoll({
        provider: 'daggerheart',
        command: '/check attr empty',
        title: i18n().customRoll,
        bonus: 0,
        initialType: 'simple'
      });
      return;
    }

    openRoll({ provider: 'custom', title: i18n().customRoll });
  };

  return (
    <ContentLayout
      currentTab="characters"
      onChangeTab={props.onChangeTab}
      onChangeCharacter={setCurrentCharacter}
      characters={characters()}
      characterId={currentCharacter()?.id}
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
                <div class="empty-character-state">
                  <p class="empty-character-state-text">{i18n().noCharacters}</p>
                  <Button onClick={openSheet}>{i18n().createCharacter}</Button>
                </div>
              </div>
            </Show>
            <div id="content-body-right">
              <Show when={size.width < 1280}>
                <div class="empty-character-state">
                  <p class="empty-character-state-text">{i18n().noCharacters}</p>
                  <Button onClick={openSheet}>{i18n().createCharacter}</Button>
                </div>
              </Show>
            </div>
          </Match>
          <Match when={characters() && !currentCharacter() && characters().length > 0}>
            <div id="content-body-left">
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
                <div class="empty-character-state">
                  <p class="empty-character-state-text">{i18n().moreCharacters}</p>
                  <Button onClick={openSheet}>{i18n().createCharacter}</Button>
                </div>
              </div>
            </Show>
          </Match>
          <Match when={currentCharacter()}>
            <Switch>
              <Match when={currentCharacter().provider === 'pathfinder2'}>
                <Pathfinder2 character={currentCharacter()} />
              </Match>
              <Match when={currentCharacter().provider === 'daggerheart'}>
                <Daggerheart character={currentCharacter()} />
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
