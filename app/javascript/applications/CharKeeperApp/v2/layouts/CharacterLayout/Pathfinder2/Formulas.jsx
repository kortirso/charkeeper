import { createMemo, createResource, createSignal, For, Show } from 'solid-js';

import { Craft } from '../../../assets';
import { DisclosureCard, createSheet } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { localize } from '../../../helpers';
import { ItemDetails } from '../../../components/substances/equipment/ItemDetails';
import { fetchFormulas, removeFormula } from './api';
import { CRAFT_TRANSLATION, Pathfinder2Crafting } from './Crafting';

export const Pathfinder2Formulas = (props) => {
  const [craftItem, setCraftItem] = createSignal();
  const [pending, setPending] = createSignal(false);

  const { Sheet, openSheet, closeSheet } = createSheet();
  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(CRAFT_TRANSLATION, locale()));

  const [response, { mutate }] = createResource(
    () => props.character.id,
    (id) => fetchFormulas(appState.accessToken, id)
  );

  const formulas = createMemo(() => (response()?.formulas || []).slice().sort((a, b) => a.name.localeCompare(b.name)));

  const openCrafting = (item) => {
    setCraftItem(item);
    openSheet();
  };

  const forget = async (item) => {
    if (pending()) return;

    setPending(true);
    try {
      const result = await removeFormula(appState.accessToken, props.character.id, item.formula_id);
      if (result.result === 'ok') mutate({ formulas: formulas().filter((entry) => entry.formula_id !== item.formula_id) });
    } finally {
      setPending(false);
    }
  };

  const completeCrafting = () => {
    closeSheet();
    setCraftItem(undefined);
    props.onReloadCharacter();
  };

  return (
    <section class="pathfinder-panel" aria-busy={response.loading}>
      <Show when={!response.loading} fallback={<p class="loading">{i18n().loading}</p>}>
        <Show when={formulas().length} fallback={<p class="empty-state">{i18n().empty}</p>}>
          <For each={formulas()}>
            {(item) =>
              <DisclosureCard
                title={item.name}
                actions={
                  <button type="button" class="disclosure-card-action" title={i18n().title} aria-label={i18n().title} onClick={() => openCrafting(item)}>
                    <Craft width={18} height={18} />
                  </button>
                }
                deleteLabel={i18n().forget}
                disabled={pending()}
                onDelete={() => forget(item)}
              >
                <ItemDetails item={item} provider="pathfinder2" embedded />
              </DisclosureCard>
            }
          </For>
        </Show>
      </Show>
      <Sheet padded title={i18n().title} closeLabel={i18n().close}>
        <Show when={craftItem()} keyed>
          {(item) => <Pathfinder2Crafting item={item} character={props.character} hasFormula onComplete={completeCrafting} />}
        </Show>
      </Sheet>
    </section>
  );
};
