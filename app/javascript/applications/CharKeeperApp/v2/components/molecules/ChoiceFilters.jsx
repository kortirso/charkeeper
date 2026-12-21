import { For } from 'solid-js';

export const ChoiceFilters = (props) => (
  <div class={props.class ? `domain-filter-list ${props.class}` : 'domain-filter-list'} role="group" aria-label={props.label}>
    <For each={props.all ? ['', ...Object.keys(props.options)] : Object.keys(props.options)}>
      {(slug) => {
        const label = () => slug ? props.options[slug] : props.all;
        const available = () => Boolean(props.available?.has(slug));
        const availableLabel = () => available() ? `${label()} · ${props.availableLabel}` : undefined;

        return (
          <button
            type="button"
            class="domain-filter"
            classList={{ active: props.value === slug, available: available() }}
            aria-label={availableLabel()}
            aria-pressed={props.value === slug}
            title={availableLabel()}
            onClick={() => props.onSelect(slug)}
          >{label()}</button>
        );
      }}
    </For>
  </div>
);
