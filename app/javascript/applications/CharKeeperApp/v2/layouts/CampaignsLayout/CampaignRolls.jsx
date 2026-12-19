import { createSignal, For, onCleanup, onMount, Show } from 'solid-js';
import { createConsumer } from '@rails/actioncable';

import { useAppState } from '../../context';
import { readFromCache } from '../../helpers';

const ROLL_COLORS = {
  C28D23: 'hope',
  '2362C2': 'fear',
  '16A34A': 'critical'
};

const formatRoll = (part) => {
  if (part.startsWith('<b>') && part.endsWith('</b>')) return <strong>{part.slice(3, -4)}</strong>;

  const color = part.match(/^<span style="color: #([0-9A-F]{6})">(.*?)<\/span>$/s);
  if (color) return <span class={ROLL_COLORS[color[1]] ? `campaign-roll-${ROLL_COLORS[color[1]]}` : undefined}>{color[2]}</span>;

  return part;
};

export const CampaignRolls = (props) => {
  const [history, setHistory] = createSignal([]);
  const [appState] = useAppState();

  onMount(async () => {
    let disposed = false;
    let consumer;

    onCleanup(() => {
      disposed = true;
      consumer?.disconnect();
    });

    const host = window.__TAURI_INTERNALS__
      ? (await readFromCache('CharKeeperHost')) || appState.rootHost
      : window.location.host;
    if (disposed) return;

    const protocol = window.location.protocol === 'http:' || host.startsWith('localhost:') ? 'ws' : 'wss';
    consumer = createConsumer(`${protocol}://${host}/cable`);
    consumer.subscriptions.create(
      { channel: 'CampaignChannel', campaign_id: props.campaignId },
      {
        received(data) {
          if (typeof data.message === 'string' && !data.welcome) setHistory((rolls) => [data.message, ...rolls]);
        }
      }
    );
  });

  return (
    <section class="gapped-column" hidden={!props.active}>
      <Show when={history().length} fallback={<p class="empty-state">{props.emptyLabel}</p>}>
        <For each={history()}>
          {(message) =>
            <p class="campaign-roll">
              <For each={message.split(/(<b>.*?<\/b>|<span style="color: #[0-9A-F]{6}">.*?<\/span>)/gs)}>
                {formatRoll}
              </For>
            </p>
          }
        </For>
      </Show>
    </section>
  );
};
