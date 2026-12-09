import { createMemo, Match, Show, Switch } from 'solid-js';

import { Campfire } from '../../../assets';
import { Button, createSheet } from '../../../components';
import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';
import { DaggerheartRest } from './DaggerheartRest';
import { CosmereRest, Dc20Rest, DndRest, NimbleRest, Pathfinder2Rest } from './SystemRests';

const TRANSLATION = {
  en: {
    close: 'Close rest panel',
    rest: 'Rest'
  },
  ru: {
    close: 'Закрыть панель отдыха',
    rest: 'Отдых'
  },
  es: {
    close: 'Cerrar panel de descanso',
    rest: 'Descanso'
  }
};

export const RestButton = (props) => {
  const [locale] = useAppLocale();
  const { isOpen, openSheet, closeSheet, Sheet } = createSheet();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const sharedProps = () => ({
    character: props.character,
    onReloadCharacter: props.onReloadCharacter,
    onReplaceCharacter: props.onReplaceCharacter
  });

  return (
    <>
      <Button class="character-rest-trigger" size="small" variant="secondary" onClick={openSheet}>
        <Campfire />
        {i18n().rest}
      </Button>
      <Sheet title={i18n().rest} closeLabel={i18n().close} class="rest-sheet">
        <Show when={isOpen()}>
          <Switch>
            <Match when={['dnd5', 'dnd2024'].includes(props.character.provider)}>
              <DndRest {...sharedProps()} />
            </Match>
            <Match when={props.character.provider === 'pathfinder2'}>
              <Pathfinder2Rest {...sharedProps()} />
            </Match>
            <Match when={props.character.provider === 'cosmere'}>
              <CosmereRest {...sharedProps()} />
            </Match>
            <Match when={props.character.provider === 'nimble'}>
              <NimbleRest {...sharedProps()} />
            </Match>
            <Match when={props.character.provider === 'dc20'}>
              <Dc20Rest {...sharedProps()} />
            </Match>
            <Match when={props.character.provider === 'daggerheart'}>
              <DaggerheartRest {...sharedProps()} onClose={closeSheet} />
            </Match>
          </Switch>
        </Show>
      </Sheet>
    </>
  );
};
