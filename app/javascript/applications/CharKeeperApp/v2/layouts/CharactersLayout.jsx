import { createMemo, createSignal, createEffect, Switch, Match, Show, For } from 'solid-js';
import { createWindowSize } from '@solid-primitives/resize-observer';
import { DragDropProvider } from '@dnd-kit/solid';

import {
  ContentLayout, NewCharacterForm, Pathfinder2, Daggerheart, Dnd5, Dnd2024, Fallout, Dc20, Nimble, Cosmere, Cthulhu7, Fate
} from '../layouts';
import { Button, CharacterPdfLink, createRoll, createSheet, LayoutNavButtonSortable } from '../components';
import { useAppLocale, useAppState } from '../context';
import { Close, DiceIcon } from '../assets';
import { localize, performResponse } from '../helpers';
import { createReorderRequest, fetchCharactersRequest, removeCharacterRequest } from './CharactersLayout/api';
import { dndClassNames, dndDescription, useDndLocale } from './CharacterLayout/Dnd5/locale';
import dc20Config from '../data/dc20.json';
import falloutConfig from '../data/fallout.json';
import nimbleConfig from '../data/nimble.json';

const TRANSLATION = {
  en: {
    close: 'Close',
    closeRoll: 'Close roll panel',
    createCharacter: 'Create character',
    deleteCharacter: 'Delete character',
    confirmDelete: (name) => `Delete «${name}»? This cannot be undone.`,
    cancel: 'Cancel',
    delete: 'Delete',
    customRoll: 'Dice',
    noCharacters: 'You do not have any characters yet. Create one to start playing.',
    moreCharacters: 'You can create more characters without any limitations.',
    level: 'Level'
  },
  ru: {
    close: 'Закрыть',
    closeRoll: 'Закрыть панель броска',
    createCharacter: 'Создать персонажа',
    deleteCharacter: 'Удалить персонажа',
    confirmDelete: (name) => `Удалить персонажа «${name}»? Это действие нельзя отменить.`,
    cancel: 'Отмена',
    delete: 'Удалить',
    customRoll: 'Кубы',
    noCharacters: 'У вас пока нет персонажей. Создайте первого, чтобы начать игру.',
    moreCharacters: 'Вы можете добавить еще персонажей без каких-либо ограничений.',
    level: 'Уровень'
  },
  es: {
    close: 'Cerrar',
    closeRoll: 'Cerrar panel de tirada',
    createCharacter: 'Crear personaje',
    deleteCharacter: 'Eliminar personaje',
    confirmDelete: (name) => `¿Eliminar a «${name}»? Esta acción no se puede deshacer.`,
    cancel: 'Cancelar',
    delete: 'Eliminar',
    customRoll: 'Dados',
    noCharacters: 'Todavía no tienes personajes. Crea uno para empezar a jugar.',
    moreCharacters: 'Puedes crear más personajes sin ninguna limitación.',
    level: 'Nivel'
  }
}

export const CharactersLayout = (props) => {
  const [characters, setCharacters] = createSignal(undefined);
  const [currentCharacter, setCurrentCharacter] = createSignal(null);
  const [deletingCharacter, setDeletingCharacter] = createSignal();
  const [deleting, setDeleting] = createSignal(false);

  const size = createWindowSize();
  const [locale] = useAppLocale();
  const dndLocale = useDndLocale();
  const [appState] = useAppState();

  const { openRoll, Roll } = createRoll();
  const { Sheet, openSheet, closeSheet } = createSheet();
  const { Sheet: DeleteSheet, openSheet: openDelete, closeSheet: closeDelete } = createSheet();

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
    if (['dnd5', 'dnd2024'].includes(character.provider)) return dndDescription(character, dndLocale());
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

    if (['dnd5', 'dnd2024'].includes(character.provider)) classNames = dndClassNames(character, dndLocale());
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

  const confirmDelete = (character) => {
    setDeletingCharacter(character);
    openDelete();
  };

  const deleteCharacter = async () => {
    if (deleting()) return;

    const id = deletingCharacter().id;
    setDeleting(true);
    const result = await removeCharacterRequest(appState.accessToken, id);
    setDeleting(false);
    performResponse(result, () => {
      setCharacters((items) => items.filter((item) => item.id !== id));
      closeDelete();
    });
  };

  const updateCharacterHead = (updatedCharacter) => {
    const update = (character) => character && character.id === updatedCharacter.id
      ? {
        ...character,
        name: updatedCharacter.name,
        avatar: updatedCharacter.avatar,
        level: updatedCharacter.level ?? character.level,
        classes: updatedCharacter.classes ?? character.classes,
        names: updatedCharacter.names ?? character.names
      }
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
                      actions={
                        <div class="character-list-actions" onClick={(event) => event.stopPropagation()}>
                          <CharacterPdfLink id={character.id} provider={character.provider} name={character.name} />
                          <button
                            type="button"
                            class="character-list-delete"
                            aria-label={`${i18n().deleteCharacter} «${character.name}»`}
                            title={i18n().deleteCharacter}
                            disabled={deleting()}
                            onClick={() => confirmDelete(character)}
                          >
                            <Close size={24} />
                          </button>
                        </div>
                      }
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
        <DeleteSheet title={i18n().deleteCharacter} closeLabel={i18n().close} padded>
          <Show when={deletingCharacter()}>
            {(character) => (
              <div class="character-delete-confirmation">
                <p>{i18n().confirmDelete(character().name)}</p>
                <div class="form-actions">
                  <Button variant="secondary" onClick={closeDelete}>{i18n().cancel}</Button>
                  <Button variant="danger" disabled={deleting()} onClick={deleteCharacter}>{i18n().delete}</Button>
                </div>
              </div>
            )}
          </Show>
        </DeleteSheet>
        <Roll character={currentCharacter()} closeLabel={i18n().closeRoll} />
      </div>
    </ContentLayout>
  );
}
