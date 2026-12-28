import { createMemo, createSignal, For, onMount, Show } from 'solid-js';

import { Button, CharacterPdfLink, createSheet, Equipment, Notes, Select, Checkbox } from '../../components';
import { useAppLocale, useAppState } from '../../context';
import { localize, performResponse } from '../../helpers';
import { fetchCharactersRequest } from '../CharactersLayout/api';
import { CampaignRolls } from './CampaignRolls';
import {
  fetchCampaignRequest, joinCampaignRequest, removeCampaignMemberRequest, removeCampaignRequest, changeCampaignRequest,
  takeCampaignCharacterRequest
} from './api';

const TRANSLATION = {
  en: {
    general: 'Overview',
    equipment: 'Equipment',
    rolls: 'Roll history',
    notes: 'Notes',
    campaignId: 'Campaign ID',
    characters: 'Campaign characters',
    noCharacters: 'There are no characters in this campaign yet.',
    noRolls: 'New rolls will appear here while the campaign is open.',
    join: 'Add a character',
    selectCharacter: 'Character',
    noEligibleCharacters: 'You have no other characters for this game system.',
    joinRequired: 'Add one of your characters to access the campaign.',
    remove: 'Remove',
    delete: 'Delete campaign',
    confirmDelete: 'Delete this campaign and its data?',
    cancel: 'Cancel',
    pregens: 'Players can choose pregen characters',
    take: 'Take'
  },
  ru: {
    general: 'Основное',
    equipment: 'Экипировка',
    rolls: 'История бросков',
    notes: 'Заметки',
    campaignId: 'ID кампании',
    characters: 'Персонажи кампании',
    noCharacters: 'В кампании пока нет персонажей.',
    noRolls: 'Новые броски появятся здесь, пока кампания открыта.',
    join: 'Добавить персонажа',
    selectCharacter: 'Персонаж',
    noEligibleCharacters: 'У вас нет других персонажей для этой игровой системы.',
    joinRequired: 'Добавьте своего персонажа, чтобы получить доступ к кампании.',
    remove: 'Убрать',
    delete: 'Удалить кампанию',
    confirmDelete: 'Удалить кампанию и её данные?',
    cancel: 'Отмена',
    pregens: 'Игроки могут выбирать подготовленных персонажей',
    take: 'Взять'
  },
  es: {
    general: 'Resumen',
    equipment: 'Equipo',
    rolls: 'Historial de tiradas',
    notes: 'Notas',
    campaignId: 'ID de campaña',
    characters: 'Personajes de la campaña',
    noCharacters: 'Todavía no hay personajes en esta campaña.',
    noRolls: 'Las nuevas tiradas aparecerán aquí mientras la campaña esté abierta.',
    join: 'Añadir un personaje',
    selectCharacter: 'Personaje',
    noEligibleCharacters: 'No tienes otros personajes para este sistema de juego.',
    joinRequired: 'Añade uno de tus personajes para acceder a la campaña.',
    remove: 'Quitar',
    delete: 'Eliminar campaña',
    confirmDelete: '¿Eliminar esta campaña y sus datos?',
    cancel: 'Cancelar',
    pregens: 'Los jugadores pueden elegir personajes pregen',
    take: 'Llevar'
  }
};

const TABS = ['general', 'equipment', 'rolls', 'notes'];

export const Campaign = (props) => {
  const [campaign, setCampaign] = createSignal(undefined);
  const [characters, setCharacters] = createSignal(undefined);
  const [requestedTab, setRequestedTab] = createSignal(undefined);
  const [characterId, setCharacterId] = createSignal(undefined);
  const [pending, setPending] = createSignal(false);

  const [appState] = useAppState();
  const [locale] = useAppLocale();

  const { Sheet: JoinSheet, openSheet: openJoin, closeSheet: closeJoin } = createSheet();
  const { Sheet: DeleteSheet, openSheet: openDelete, closeSheet: closeDelete } = createSheet();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const canAccessTabs = () => props.joined || campaign()?.own;
  const visibleTabs = createMemo(() => props.isDesktop ? TABS.slice(1) : TABS);
  const activeTab = () => {
    if (!canAccessTabs()) return 'general';

    return visibleTabs().includes(requestedTab()) ? requestedTab() : visibleTabs()[0];
  };
  const availableCharacters = createMemo(() => (characters() || []).filter((character) =>
    character.provider === campaign()?.provider &&
    !campaign().characters.some((member) => member.character_id === character.id)
  ));

  const loadCampaign = async () => {
    const result = await fetchCampaignRequest(appState.accessToken, props.id);
    if (result.campaign) setCampaign(result.campaign);
  };

  onMount(loadCampaign);

  const showJoin = async () => {
    setCharacterId(undefined);
    openJoin();

    if (characters()) return;
    const result = await fetchCharactersRequest(appState.accessToken);
    if (result.characters) setCharacters(result.characters);
  };

  const mutate = async (request, onSuccess) => {
    if (pending()) return;

    setPending(true);
    try {
      const result = await request();
      performResponse(result, onSuccess);
    } finally {
      setPending(false);
    }
  };

  const addCharacter = () => {
    const id = characterId();
    if (!id) return;

    return mutate(
      () => joinCampaignRequest(appState.accessToken, props.id, id), // eslint-disable-line solid/reactivity
      () => { // eslint-disable-line solid/reactivity
        closeJoin();
        props.onJoin(campaign());
        loadCampaign();
      }
    );
  };

  const removeCharacter = (id) => mutate(
    () => removeCampaignMemberRequest(appState.accessToken, props.id, id), // eslint-disable-line solid/reactivity
    () => setCampaign((current) => ({ ...current, characters: current.characters.filter((member) => member.id !== id) }))
  );

  const deleteCampaign = () => mutate(
    () => removeCampaignRequest(appState.accessToken, props.id), // eslint-disable-line solid/reactivity
    props.onDelete
  );

  const changePregens = () => mutate(
    () => changeCampaignRequest(appState.accessToken, props.id, { pregens: !campaign().pregens }), // eslint-disable-line solid/reactivity
    () => setCampaign((current) => ({ ...current, pregens: !campaign().pregens })) // eslint-disable-line solid/reactivity
  )

  const takeCharacter = (id) => mutate(
    () => takeCampaignCharacterRequest(appState.accessToken, props.id, id), // eslint-disable-line solid/reactivity
    () => setCampaign((current) => ({
      ...current,
      characters: current.characters.map((member) => {
        if (member.character_id !== id) return member;

        return { ...member, is_pregen: false }
      })
    }))
  );

  const renderGeneral = () => (
    <section class="campaign-detail">
      <Show when={campaign()} fallback={<div class="loading">…</div>}>
        <h1 class="campaign-title">{campaign().name}</h1>
        <p>{i18n().campaignId} <code class="campaign-id">{campaign().id}</code></p>
        <Show when={campaign().own}>
          <Checkbox label={i18n().pregens} checked={campaign().pregens} onChange={changePregens} />
        </Show>
        <Show when={canAccessTabs() || campaign()?.pregens} fallback={<p>{i18n().joinRequired}</p>}>
          <h2>{i18n().characters}</h2>
          <Show when={campaign().characters.length} fallback={<p class="empty-state">{i18n().noCharacters}</p>}>
            <ul class="gapped-column">
              <For each={campaign().characters}>
                {(member) =>
                  <li class="campaign-member">
                    <span>{member.name}</span>
                    <CharacterPdfLink id={member.character_id} provider={campaign().provider} name={member.name} />
                    <Show when={campaign().own}>
                      <Button variant="secondary" size="small" disabled={pending()} onClick={() => removeCharacter(member.id)}>{i18n().remove}</Button>
                    </Show>
                    <Show when={!campaign().own && member.is_pregen}>
                      <Button variant="secondary" size="small" onClick={() => takeCharacter(member.character_id)}>{i18n().take}</Button>
                    </Show>
                  </li>
                }
              </For>
            </ul>
          </Show>
        </Show>
        <div class="campaign-actions">
          <Button onClick={showJoin}>{i18n().join}</Button>
          <Show when={campaign().own}>
            <Button variant="danger" onClick={openDelete}>{i18n().delete}</Button>
          </Show>
        </div>
      </Show>
    </section>
  );

  return (
    <>
      <Show when={props.isDesktop}>
        <div id="content-body-left" class="character-general-pane">{renderGeneral()}</div>
      </Show>
      <div id="content-body-right" class="character-workspace">
        <Show when={campaign() && canAccessTabs()}>
          <nav class="character-tabs" aria-label={campaign().name}>
            <For each={visibleTabs()}>
              {(id) =>
                <button
                  type="button"
                  class="character-tab"
                  classList={{ active: activeTab() === id }}
                  aria-pressed={activeTab() === id}
                  onClick={() => setRequestedTab(id)}
                >{i18n()[id]}</button>
              }
            </For>
          </nav>
        </Show>
        <div class="character-tab-content" classList={{ 'character-general-pane': !props.isDesktop && activeTab() === 'general' }}>
          <Show when={!props.isDesktop && activeTab() === 'general'}>{renderGeneral()}</Show>
          <Show when={campaign() && canAccessTabs()}>
            <Show when={activeTab() === 'equipment'}>
              <Equipment forCampaign character={campaign()} catalogDisabled={campaign().provider === 'fate'} />
            </Show>
            <CampaignRolls campaignId={props.id} active={activeTab() === 'rolls'} emptyLabel={i18n().noRolls} />
            <Show when={activeTab() === 'notes'}>
              <Notes type="campaigns" noteableId={props.id} />
            </Show>
          </Show>
        </div>
      </div>
      <JoinSheet title={i18n().join}>
        <div class="campaign-sheet">
          <Show when={characters()} fallback={<div class="loading">…</div>}>
            <Show when={availableCharacters().length} fallback={<p class="empty-state">{i18n().noEligibleCharacters}</p>}>
              <Select
                label={i18n().selectCharacter}
                options={Object.fromEntries(availableCharacters().map((character) => [character.id, character.name]))}
                value={characterId()}
                onSelect={setCharacterId}
              />
              <div class="form-actions">
                <Button disabled={!characterId() || pending()} onClick={addCharacter}>{i18n().join}</Button>
              </div>
            </Show>
          </Show>
        </div>
      </JoinSheet>
      <DeleteSheet title={i18n().delete}>
        <div class="campaign-sheet">
          <p>{i18n().confirmDelete}</p>
          <div class="form-actions">
            <Button variant="secondary" onClick={closeDelete}>{i18n().cancel}</Button>
            <Button variant="danger" disabled={pending()} onClick={deleteCampaign}>{i18n().delete}</Button>
          </div>
        </div>
      </DeleteSheet>
    </>
  );
};
