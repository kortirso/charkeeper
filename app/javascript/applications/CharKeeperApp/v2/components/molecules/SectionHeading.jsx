import { Show } from 'solid-js';

export const SectionHeading = (props) => (
  <div class={props.variant === 'stat' ? 'character-stat-heading' : 'character-section-heading'}>
    <div class="character-section-heading-title">
      <h2>{props.title}</h2>
      <Show when={props.hint}>
        <span class="character-section-heading-hint">{props.hint}</span>
      </Show>
    </div>
    {props.children}
  </div>
);
