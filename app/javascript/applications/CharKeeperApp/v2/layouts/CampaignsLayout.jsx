import { createEffect, createMemo, createSignal, For, Show, batch } from 'solid-js';
import { createWindowSize } from '@solid-primitives/resize-observer';

import { Campaigns } from '../assets';
import { Button, createSheet, Input, LayoutNavButton, Select } from '../components';
import { useAppLocale, useAppState } from '../context';
import { SYSTEM_NAMES } from '../data/systems';
import { localize, performResponse } from '../helpers';
import { ContentLayout } from './ContentLayout';
import { Campaign } from './CampaignsLayout/Campaign';
import { createCampaignRequest, fetchCampaignsRequest, findCampaignRequest } from './CampaignsLayout/api';

const TRANSLATION = {
  en: {
    create: 'Create campaign',
    name: 'Campaign name',
    system: 'Game system',
    empty: 'You do not have any campaigns yet.',
    choose: 'Select a campaign from the list or create a new one.',
    find: 'Find campaign',
    campaignId: 'Campaign ID',
    loading: 'Loading campaigns…',
    cancel: 'Cancel'
  },
  ru: {
    create: 'Создать кампанию',
    name: 'Название кампании',
    system: 'Игровая система',
    empty: 'У вас пока нет кампаний.',
    choose: 'Выберите кампанию из списка или создайте новую.',
    find: 'Найти кампанию',
    campaignId: 'ID кампании',
    loading: 'Загружаем кампании…',
    cancel: 'Отмена'
  },
  es: {
    create: 'Crear campaña',
    name: 'Nombre de la campaña',
    system: 'Sistema de juego',
    empty: 'Todavía no tienes campañas.',
    choose: 'Selecciona una campaña de la lista o crea una nueva.',
    find: 'Buscar campaña',
    campaignId: 'ID de campaña',
    loading: 'Cargando campañas…',
    cancel: 'Cancelar'
  }
};

export const CampaignsLayout = (props) => {
  const [campaigns, setCampaigns] = createSignal(undefined);
  const [currentCampaign, setCurrentCampaign] = createSignal(undefined);
  const [searchId, setSearchId] = createSignal('');
  const [name, setName] = createSignal('');
  const [provider, setProvider] = createSignal(undefined);
  const [creating, setCreating] = createSignal(false);
  const [searching, setSearching] = createSignal(false);

  const size = createWindowSize();
  const [locale] = useAppLocale();
  const [appState] = useAppState();
  const { Sheet, openSheet, closeSheet } = createSheet();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const isDesktop = () => size.width >= 1280;
  const currentId = () => currentCampaign()?.id;
  const joined = createMemo(() => campaigns()?.some((campaign) => campaign.id === currentId()));

  const selectableCampaigns = createMemo(() => currentCampaign() && !joined()
    ? [...campaigns(), currentCampaign()]
    : campaigns());

  createEffect(() => {
    if (appState.accessToken === undefined) return;

    fetchCampaignsRequest(appState.accessToken).then((result) => {
      if (result.campaigns) setCampaigns(result.campaigns);
      else setCampaigns([]);
    });
  });

  const addCampaign = (campaign) => setCampaigns((current) =>
    current.some((item) => item.id === campaign.id) ? current : [campaign, ...current]
  );

  const removeCampaign = (id) => {
    if (currentId() === id) setCurrentCampaign(undefined);
    setCampaigns((current) => current.filter((campaign) => campaign.id !== id));
  };

  const openNewCampaign = () => batch(() => {
    setName('');
    setProvider(undefined);
    openSheet();
  });

  const save = async (event) => {
    event.preventDefault();
    if (!name().trim() || !provider() || creating()) return;

    setCreating(true);
    try {
      const result = await createCampaignRequest(appState.accessToken, { name: name().trim(), provider: provider() });
      performResponse(
        result,
        function() {
          batch(() => {
            addCampaign(result.campaign);
            setCurrentCampaign(result.campaign);
          });
          closeSheet();
        }
      );
    } finally {
      setCreating(false);
    }
  };

  const find = async (event) => {
    event.preventDefault();
    const id = searchId().trim();
    if (!id || searching()) return;

    setSearching(true);
    try {
      const result = await findCampaignRequest(appState.accessToken, id);
      performResponse(
        result,
        function() {
          batch(() => {
            setSearchId('');
            setCurrentCampaign(result.campaign);
          });
        }
      );
    } finally {
      setSearching(false);
    }
  };

  return (
    <ContentLayout
      currentTab="campaigns"
      onChangeTab={props.onChangeTab}
      collection={selectableCampaigns()}
      selectedId={currentId()}
      onSelectItem={setCurrentCampaign}
      onCreateItem={openNewCampaign}
    >
      <div id="content-body">
        <Show when={currentId()} keyed fallback={
          <>
            <div id="content-body-left" aria-busy={campaigns() === undefined}>
              <Show when={campaigns()} fallback={<div class="loading">{i18n().loading}</div>}>
                <Show when={!isDesktop()}>
                  <Button class="collection-create-action" onClick={openNewCampaign}>{i18n().create}</Button>
                </Show>
                <For each={campaigns()}>
                  {(campaign) =>
                    <LayoutNavButton
                      icon={Campaigns}
                      bigTitle
                      title={campaign.name}
                      description={SYSTEM_NAMES[campaign.provider]}
                      onClick={() => setCurrentCampaign(campaign)}
                    />
                  }
                </For>
                <form class="campaign-search" onSubmit={find}>
                  <Input label={i18n().campaignId} value={searchId()} onInput={setSearchId} />
                  <Button type="submit" variant="secondary" disabled={!searchId().trim() || searching()}>{i18n().find}</Button>
                </form>
              </Show>
            </div>
            <Show when={isDesktop()}>
              <div id="content-body-right">
                <Show when={campaigns()}>
                  <div class="collection-empty-state">
                    <p class="collection-empty-state-text">{campaigns().length ? i18n().choose : i18n().empty}</p>
                    <Button onClick={openNewCampaign}>{i18n().create}</Button>
                  </div>
                </Show>
              </div>
            </Show>
          </>
        }>
          {(id) =>
            <Campaign
              id={id}
              joined={joined()}
              isDesktop={isDesktop()}
              onJoin={addCampaign}
              onDelete={() => removeCampaign(id)}
            />
          }
        </Show>
        <Sheet title={i18n().create}>
          <form class="new-character-form" onSubmit={save}>
            <div class="new-character-form-content">
              <Input label={i18n().name} value={name()} onInput={setName} maxlength={50} required />
              <Select label={i18n().system} options={SYSTEM_NAMES} value={provider()} onSelect={setProvider} />
            </div>
            <div class="new-character-form-footer">
              <Button variant="secondary" class="new-character-form-footer-action" onClick={closeSheet}>{i18n().cancel}</Button>
              <Button type="submit" class="new-character-form-footer-action" disabled={!name().trim() || !provider() || creating()}>{i18n().create}</Button>
            </div>
          </form>
        </Sheet>
      </div>
    </ContentLayout>
  );
};
