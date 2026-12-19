import { createMemo, For, Show, children } from 'solid-js';

import { ContentNavButton, Select } from '../components';
import { useAppLocale } from '../context';
import { List, Homebrew, Campaigns, Edit, Logo } from '../assets';
import { localize } from '../helpers';

const TRANSLATION = {
  en: {
    characters: 'Characters',
    homebrews: 'Homebrews',
    campaigns: 'Campaigns',
    settings: 'Settings',
    characterSelection: 'Select character',
    allCharacters: 'Show all characters',
    newCharacter: 'Create character',
    campaignSelection: 'Select campaign',
    allCampaigns: 'Show all campaigns',
    newCampaign: 'Create campaign'
  },
  ru: {
    characters: 'Персонажи',
    homebrews: 'Homebrews',
    campaigns: 'Кампании',
    settings: 'Настройки',
    characterSelection: 'Выберите персонажа',
    allCharacters: 'Показать всех персонажей',
    newCharacter: 'Создать персонажа',
    campaignSelection: 'Выберите кампанию',
    allCampaigns: 'Показать все кампании',
    newCampaign: 'Создать кампанию'
  },
  es: {
    characters: 'Personajes',
    homebrews: 'Homebrews',
    campaigns: 'Campañas',
    settings: 'Configuración',
    characterSelection: 'Seleccionar personaje',
    allCharacters: 'Mostrar todos los personajes',
    newCharacter: 'Crear personaje',
    campaignSelection: 'Seleccionar campaña',
    allCampaigns: 'Mostrar todas las campañas',
    newCampaign: 'Crear campaña'
  }
}

export const ContentLayout = (props) => {
  const safeChildren = children(() => props.children);

  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const isCampaign = () => props.currentTab === 'campaigns';
  const selectionLabel = () => isCampaign() ? i18n().campaignSelection : i18n().characterSelection;

  const selectOptions = createMemo(() => {
    if (!props.collection) return {};

    return {
      ...Object.fromEntries(props.collection.map((item) => [item.id, item.name])),
      'show-all': isCampaign() ? i18n().allCampaigns : i18n().allCharacters,
      'create-new': isCampaign() ? i18n().newCampaign : i18n().newCharacter
    };
  });

  const selectItem = (id) => {
    if (id === 'create-new') return props.onCreateItem();
    if (id === 'show-all') return props.onSelectItem(null);

    props.onSelectItem(props.collection.find((item) => String(item.id) === id));
  };

  return (
    <div id="content-layout">
      <div id="content-header">
        <div id="content-header-logo">
          <Logo />
        </div>
        <Show when={props.collection && props.selectedId}>
          <div class="content-header-collection-select">
            <Select
              aria-label={selectionLabel()}
              placeholder={selectionLabel()}
              options={selectOptions()}
              onSelect={selectItem}
              value={String(props.selectedId)}
            />
          </div>
        </Show>
        <Show when={props.headerActions}>
          <div class="content-header-actions">{props.headerActions}</div>
        </Show>
      </div>
      <div id="content">
        {safeChildren()}
        <div id="content-nav">
          <For each={[['characters', <List />], ['homebrews', <Homebrew />], ['campaigns', <Campaigns />], ['settings', <Edit />]]}>
            {(item) =>
              <ContentNavButton active={props.currentTab === item[0]} text={i18n()[item[0]]} onClick={() => props.onChangeTab(item[0])}>
                {item[1]}
              </ContentNavButton>
            }
          </For>
        </div>
      </div>
    </div>
  );
}
