import { createMemo, For, Show } from 'solid-js';

export const CharacterKeyStats = (props) => {
  const items = createMemo(() => (props.items || []).filter((item) => (
    item.value !== undefined && item.value !== null && item.value !== ''
  )));

  const content = (item) => (
    <>
      <span class="character-stat-title">{item.name}</span>
      <Show when={item.action && !item.scenario} fallback={<strong>{item.value}</strong>}>
        <div class="character-stat-actions">
          <strong>{item.value}</strong>
          {item.action}
        </div>
      </Show>
      <Show when={item.detail}><small>{item.detail}</small></Show>
    </>
  );

  return (
    <div
      class={`character-stat-grid ${props.gridClass || 'character-stat-grid-three character-key-stats'}`}
      classList={{ raised: props.raised }}
    >
      <For each={items()}>
        {(item) =>
          <Show
            when={item.scenario}
            fallback={<div class="character-stat">{content(item)}</div>}
          >
            <button
              type="button"
              class="character-stat character-stat-rollable"
              onClick={() => props.onOpenRoll?.(item.scenario)}
            >
              {content(item)}
            </button>
          </Show>
        }
      </For>
    </div>
  );
};
