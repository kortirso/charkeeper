import { createSignal, Switch, Match } from 'solid-js';

import { CharactersLayout, HomebrewsLayout, CampaignsLayout, SettingsLayout, SessionLayout } from './layouts';
import { useAppState } from './context';

const Tabs = () => {
  const [currentTab, setCurrentTab] = createSignal('characters');

  return (
    <Switch>
      <Match when={currentTab() === 'characters'}><CharactersLayout onChangeTab={setCurrentTab} /></Match>
      <Match when={currentTab() === 'homebrews'}><HomebrewsLayout onChangeTab={setCurrentTab} /></Match>
      <Match when={currentTab() === 'campaigns'}><CampaignsLayout onChangeTab={setCurrentTab} /></Match>
      <Match when={currentTab() === 'settings'}><SettingsLayout onChangeTab={setCurrentTab} /></Match>
    </Switch>
  );
};

export const Content = () => {
  const [appState] = useAppState();

  return (
    <div class="ck-v2" data-color-mode={appState.colorSchema} data-color-scheme={appState.colorTheme}>
      <SessionLayout>
        <Tabs />
      </SessionLayout>
    </div>
  );
};
