import { createEffect, createMemo, createSignal, For, Show } from 'solid-js';

import { Arrow, Close, DiceIcon, Edit } from '../../../assets';
import { Button, createSheet, Select, TextArea } from '../../../components';
import { updateCharacterAttributesRequest } from '../../../components/substances/character/api';
import { useAppLocale, useAppState } from '../../../context';
import config from '../../../data/daggerheart.json';
import { localize, performResponse } from '../../../helpers';
import {
  addCharacterDomainCardRequest, fetchCharacterDomainCardsRequest, fetchDaggerheartDomainCardsRequest,
  removeCharacterDomainCardRequest, updateCharacterDomainCardRequest
} from './domainCardsApi';

const TRANSLATION = {
  en: {
    add: 'Add domain cards',
    addCard: 'Add card',
    ability: 'Ability',
    automaticTrait: 'Class trait',
    cardLimit: 'Cards',
    cardNote: 'Card note',
    close: 'Back',
    delete: 'Remove card',
    editNote: 'Edit note',
    empty: 'No cards here yet.',
    learned: 'Added',
    level: 'Level',
    loadout: 'Loadout',
    loadoutLimit: 'Loadout',
    recall: 'Recall',
    roll: 'Roll spellcast trait',
    save: 'Save',
    selectDomain: 'Domain filter',
    selectTrait: 'Alternative spellcast trait',
    spellcast: 'Spellcast',
    spell: 'Spell',
    grimoire: 'Grimoire',
    toLoadout: 'Move to loadout',
    toVault: 'Move to vault',
    vault: 'Vault'
  },
  ru: {
    add: 'Добавить карты доменов',
    addCard: 'Добавить карту',
    ability: 'Способность',
    automaticTrait: 'Характеристика класса',
    cardLimit: 'Карты',
    cardNote: 'Заметка о карте',
    close: 'Назад',
    delete: 'Удалить карту',
    editNote: 'Изменить заметку',
    empty: 'Здесь пока нет карт.',
    learned: 'Добавлена',
    level: 'Уровень',
    loadout: 'Инвентарь',
    loadoutLimit: 'Инвентарь',
    recall: 'Возврат',
    roll: 'Бросить характеристику заклинателя',
    save: 'Сохранить',
    selectDomain: 'Фильтр по домену',
    selectTrait: 'Альтернативная характеристика заклинателя',
    spellcast: 'Заклинательная характеристика',
    spell: 'Заклинание',
    grimoire: 'Гримуар',
    toLoadout: 'Переместить в инвентарь',
    toVault: 'Переместить в хранилище',
    vault: 'Хранилище'
  },
  es: {
    add: 'Añadir cartas de Dominio',
    addCard: 'Añadir carta',
    ability: 'Habilidad',
    automaticTrait: 'Atributo de clase',
    cardLimit: 'Cartas',
    cardNote: 'Nota de la carta',
    close: 'Volver',
    delete: 'Eliminar carta',
    editNote: 'Editar nota',
    empty: 'Todavía no hay cartas aquí.',
    learned: 'Añadida',
    level: 'Nivel',
    loadout: 'Carga',
    loadoutLimit: 'Carga',
    recall: 'Recuperación',
    roll: 'Tirar atributo de conjuro',
    save: 'Guardar',
    selectDomain: 'Filtro por dominio',
    selectTrait: 'Atributo de conjuro alternativo',
    spellcast: 'Atributo de conjuro',
    spell: 'Hechizo',
    grimoire: 'Grimorio',
    toLoadout: 'Mover a la carga',
    toVault: 'Mover al baúl',
    vault: 'Baúl'
  }
};

const signed = (value) => Number(value) > 0 ? `+${value}` : value ?? '—';

export const DaggerheartDomainCards = (props) => {
  const [cards, setCards] = createSignal(undefined);
  const [catalogCards, setCatalogCards] = createSignal(undefined);
  const [catalogOpen, setCatalogOpen] = createSignal(false);
  const [activeDomain, setActiveDomain] = createSignal();
  const [pendingCardId, setPendingCardId] = createSignal();
  const [savingTrait, setSavingTrait] = createSignal(false);
  const [editingCard, setEditingCard] = createSignal();
  const [note, setNote] = createSignal('');

  const [appState] = useAppState();
  const [locale] = useAppLocale();

  const { Sheet: NoteSheet, openSheet: openNoteSheet, closeSheet: closeNoteSheet } = createSheet();
  const { Sheet: TraitSheet, openSheet: openTraitSheet, closeSheet: closeTraitSheet } = createSheet();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const character = () => props.character;
  const loading = createMemo(() => cards() === undefined || catalogCards() === undefined);

  const currentLocale = createMemo(() => {
    const providerLocale = appState.providerLocales.daggerheart;
    if (providerLocale && providerLocale.includes(`${locale()}-`)) return providerLocale;

    return locale();
  });

  const domains = createMemo(() => ({ ...config.domains, ...(character().homebrew_domains || {}) }));
  const availableDomains = createMemo(() => new Set(character().selected_domains || []));
  const domainName = (slug) => localize(domains()[slug]?.name || { en: slug }, currentLocale());
  const domainEntries = createMemo(() => {
    const localeValue = currentLocale();
    return Object.keys(domains())
      .map((slug) => ({ slug, available: availableDomains().has(slug), name: domainName(slug) }))
      .sort((left, right) => Number(right.available) - Number(left.available)
        || left.name.localeCompare(right.name, localeValue))
      .map((domain) => domain.slug);
  });

  let loadKey;
  createEffect(() => {
    const nextLoadKey = `${character().id}:${character().level}`;
    if (nextLoadKey === loadKey) return;
    loadKey = nextLoadKey;

    setCards(undefined);
    setCatalogCards(undefined);
    Promise.all([
      fetchCharacterDomainCardsRequest(appState.accessToken, character().id),
      fetchDaggerheartDomainCardsRequest(appState.accessToken, character().level)
    ]).then(([characterData, catalogData]) => {
      if (characterData.spells) setCards(characterData.spells);
      if (catalogData.spells) setCatalogCards(catalogData.spells);
    });
  });

  createEffect(() => {
    const entries = domainEntries();
    if (activeDomain() && entries.includes(activeDomain())) return;

    setActiveDomain(entries.find((slug) => availableDomains().has(slug)) || entries[0]);
  });

  const learnedSlugs = createMemo(() => new Set((cards() || []).map((card) => card.slug)));
  const loadoutCards = createMemo(() => (cards() || []).filter((card) => card.ready_to_use));
  const vaultCards = createMemo(() => (cards() || []).filter((card) => !card.ready_to_use));
  const catalogDomainCards = createMemo(() => (catalogCards() || [])
    .filter((card) => card.origin_value === activeDomain())
    .sort((left, right) => Number(left.conditions?.level || 0) - Number(right.conditions?.level || 0)));

  const groupedCards = (items) => domainEntries()
    .map((domain) => [domain, items.filter((card) => card.origin_value === domain)])
    .filter(([, domainCards]) => domainCards.length > 0);

  const traitSlug = () => character().spellcast_traits?.[0];
  const traitBonus = () => traitSlug()
    ? Number(character().modified_traits?.[traitSlug()] || 0) + Number(character().spell_bonus || 0)
    : null;
  const traitOptions = createMemo(() => Object.fromEntries([
    ['automatic', i18n().automaticTrait],
    ...Object.entries(config.traits).map(([slug, values]) => [slug, localize(values.name, currentLocale())])
  ]));

  const rollSpellcast = () => {
    if (!traitSlug()) return;

    props.onOpenRoll({
      provider: 'daggerheart',
      command: `/check attack ${traitSlug()}`,
      title: localize(config.traits[traitSlug()].name, currentLocale()),
      bonus: traitBonus()
    });
  };

  const changeTrait = async (value) => {
    if (savingTrait()) return;

    setSavingTrait(true);
    const result = await updateCharacterAttributesRequest(
      appState.accessToken, 'daggerheart', character().id,
      { spellcast_trait: value === 'automatic' ? null : value }
    );
    performResponse(
      result,
      function() { // eslint-disable-line solid/reactivity
        props.onReplaceCharacter(result.character);
        closeTraitSheet();
        setSavingTrait(false);
      },
      function() {
        setSavingTrait(false);
      }
    );
  };

  const addCard = async (card) => {
    if (pendingCardId() || learnedSlugs().has(card.slug)) return;

    setPendingCardId(card.id);
    const result = await addCharacterDomainCardRequest(appState.accessToken, character().id, card.id);
    performResponse(
      result,
      async function() { // eslint-disable-line solid/reactivity
        setCards((current) => [result.spell, ...current]);
        setPendingCardId();
        await props.onReloadCharacter();
      },
      function() {
        setPendingCardId();
      }
    );
  };

  const updateCard = async (card, payload, afterSuccess) => {
    if (pendingCardId()) return;

    setPendingCardId(card.id);
    const result = await updateCharacterDomainCardRequest(appState.accessToken, character().id, card.id, payload);
    performResponse(
      result,
      async function() { // eslint-disable-line solid/reactivity
        setCards((current) => current.map((item) => item.id === card.id ? { ...item, ...payload } : item));
        afterSuccess?.();
        setPendingCardId();
        await props.onReloadCharacter();
      },
      function() {
        setPendingCardId();
      }
    );
  };

  const removeCard = async (card) => {
    if (pendingCardId()) return;

    setPendingCardId(card.id);
    const result = await removeCharacterDomainCardRequest(appState.accessToken, character().id, card.id);
    performResponse(
      result,
      async function() { // eslint-disable-line solid/reactivity
        setCards((current) => current.filter((item) => item.id !== card.id));
        setPendingCardId();
        await props.onReloadCharacter();
      },
      function() {
        setPendingCardId();
      }
    );
  };

  const editNote = (card) => {
    setEditingCard(card);
    setNote(card.notes || '');
    openNoteSheet();
  };

  const saveNote = () => updateCard(editingCard(), { notes: note().trim() || null }, () => {
    closeNoteSheet();
    setEditingCard();
  });

  const cardType = (card) => card.info?.type ? i18n()[card.info.type] || card.info.type : null;

  return (
    <section class="domain-cards-v2" aria-busy={loading()}>
      <div class="domain-card-summary">
        <div><span>{i18n().cardLimit}</span><strong>{(cards() || []).length} / {character().domain_cards_max}</strong></div>
        <div><span>{i18n().loadoutLimit}</span><strong>{loadoutCards().length} / {character().loadout}</strong></div>
        <div class="domain-spellcast-stat">
          <span>{i18n().spellcast}</span>
          <div class="domain-spellcast-actions">
            <Show when={traitSlug()} fallback={<strong>—</strong>}>
              <button type="button" aria-label={i18n().roll} title={i18n().roll} onClick={rollSpellcast}>
                <DiceIcon type="D20" size={20} />
                <strong>{localize(config.traits[traitSlug()].shortName, currentLocale())} {signed(traitBonus())}</strong>
              </button>
            </Show>
            <button
              type="button"
              class="domain-spellcast-settings"
              aria-label={i18n().selectTrait}
              title={i18n().selectTrait}
              onClick={openTraitSheet}
            ><Edit size={18} /></button>
          </div>
        </div>
      </div>
      <Show when={!loading()} fallback={<div class="loading">…</div>}>
        <Show
          when={!catalogOpen()}
          fallback={
            <div class="domain-card-catalog">
              <div class="domain-card-toolbar">
                <h2>{i18n().add}</h2>
                <Button size="small" variant="secondary" onClick={() => setCatalogOpen(false)}>{i18n().close}</Button>
              </div>
              <div class="domain-filter-list" role="tablist" aria-label={i18n().selectDomain}>
                <For each={domainEntries()}>
                  {(domain) =>
                    <button
                      type="button"
                      role="tab"
                      class="domain-filter"
                      classList={{ active: activeDomain() === domain, available: availableDomains().has(domain) }}
                      aria-selected={activeDomain() === domain}
                      onClick={() => setActiveDomain(domain)}
                    >{domainName(domain)}</button>
                  }
                </For>
              </div>
              <Show when={catalogDomainCards().length > 0} fallback={<p class="empty-state">{i18n().empty}</p>}>
                <div class="domain-card-list">
                  <For each={catalogDomainCards()}>
                    {(card) =>
                      <article class="domain-card-v2" classList={{ learned: learnedSlugs().has(card.slug) }}>
                        <div class="domain-card-heading">
                          <div>
                            <strong>{card.title}</strong>
                            <small>{cardType(card)} · {i18n().level} {card.conditions?.level}</small>
                          </div>
                          <Button
                            size="small"
                            disabled={learnedSlugs().has(card.slug) || pendingCardId()}
                            onClick={() => addCard(card)}
                          >{learnedSlugs().has(card.slug) ? i18n().learned : i18n().addCard}</Button>
                        </div>
                        <div class="domain-card-description markdown-content" innerHTML={card.description} /> {/* eslint-disable-line solid/no-innerhtml */}
                      </article>
                    }
                  </For>
                </div>
              </Show>
            </div>
          }
        >
          <Button class="domain-card-add" onClick={() => setCatalogOpen(true)}>{i18n().add}</Button>
          <For each={[[i18n().loadout, loadoutCards(), true], [i18n().vault, vaultCards(), false]]}>
            {([title, sectionCards, readyToUse]) =>
              <section class="domain-card-section">
                <div class="domain-card-section-heading">
                  <h2>{title}</h2>
                  <span>{sectionCards.length}</span>
                </div>
                <Show when={sectionCards.length > 0} fallback={<p class="empty-state">{i18n().empty}</p>}>
                  <For each={groupedCards(sectionCards)}>
                    {([domain, domainCards]) =>
                      <div class="domain-card-group">
                        <h3 classList={{ available: availableDomains().has(domain) }}>{domainName(domain)}</h3>
                        <div class="domain-card-list">
                          <For each={domainCards}>
                            {(card) =>
                              <article class="domain-card-v2">
                                <div class="domain-card-heading">
                                  <div>
                                    <strong>{card.title}</strong>
                                    <small>{cardType(card)} · {i18n().level} {card.level}</small>
                                  </div>
                                  <div class="domain-card-actions">
                                    <button
                                      type="button"
                                      aria-label={i18n().editNote}
                                      title={i18n().editNote}
                                      disabled={pendingCardId()}
                                      onClick={() => editNote(card)}
                                    ><Edit size={18} /></button>
                                    <button
                                      type="button"
                                      aria-label={readyToUse ? i18n().toVault : i18n().toLoadout}
                                      title={readyToUse ? i18n().toVault : i18n().toLoadout}
                                      disabled={pendingCardId()}
                                      onClick={() => updateCard(card, { ready_to_use: !readyToUse })}
                                    >
                                      <Show when={!readyToUse && card.info?.recall !== undefined}>
                                        <span>{i18n().recall}: {card.info.recall}</span>
                                      </Show>
                                      <Arrow top={!readyToUse} bottom={readyToUse} size={18} />
                                    </button>
                                    <button
                                      type="button"
                                      aria-label={i18n().delete}
                                      title={i18n().delete}
                                      disabled={pendingCardId()}
                                      onClick={() => removeCard(card)}
                                    ><Close size={20} /></button>
                                  </div>
                                </div>
                                <div class="domain-card-description markdown-content" innerHTML={card.description} /> {/* eslint-disable-line solid/no-innerhtml */}
                                <Show when={card.notes}><p class="domain-card-note">{card.notes}</p></Show>
                              </article>
                            }
                          </For>
                        </div>
                      </div>
                    }
                  </For>
                </Show>
              </section>
            }
          </For>
        </Show>
      </Show>
      <TraitSheet title={i18n().selectTrait} closeLabel={i18n().close}>
        <div class="domain-trait-form">
          <Select
            disabled={savingTrait()}
            label={i18n().selectTrait}
            options={traitOptions()}
            value={character().spellcast_trait || 'automatic'}
            onChange={changeTrait}
          />
        </div>
      </TraitSheet>
      <NoteSheet title={editingCard()?.title} closeLabel={i18n().close}>
        <Show when={editingCard()}>
          <div class="domain-card-note-form">
            <TextArea rows="4" maxlength="250" label={i18n().cardNote} value={note()} onInput={setNote} />
            <div class="form-actions">
              <Button disabled={pendingCardId()} onClick={saveNote}>{i18n().save}</Button>
            </div>
          </div>
        </Show>
      </NoteSheet>
    </section>
  );
};
