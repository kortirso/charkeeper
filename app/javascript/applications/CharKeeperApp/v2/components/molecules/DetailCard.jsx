import { Show } from 'solid-js';

export const DetailCard = (props) => (
  <article class="character-detail-card" classList={{ 'character-detail-card-primary': props.highlighted }}>
    <span>{props.label}</span>
    <Show when={props.value != null}>
      <strong>{props.value}</strong>
    </Show>
    <Show when={props.description}>
      <p>{props.description}</p>
    </Show>
  </article>
);
