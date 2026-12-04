import { Match, Switch } from 'solid-js';

export const PlotDieSymbol = (props) => (
  <svg class="plot-die-symbol" viewBox="0 0 32 32" aria-hidden="true">
    <Switch>
      <Match when={props.type === 'opportunity'}>
        <circle cx="16" cy="16" r="6.25" />
        <path d="M16 3.5v4M16 24.5v4M3.5 16h4M24.5 16h4M7.2 7.2l2.8 2.8M22 22l2.8 2.8M24.8 7.2L22 10M10 22l-2.8 2.8" />
      </Match>
      <Match when={props.type === 'complication'}>
        <path d="M16 2.5l3.2 5.7 6.1-2.3-1.6 6.3 5.8 2.9-5.3 3.7 2.5 6-6.5-.7-4.2 5-4.2-5-6.5.7 2.5-6-5.3-3.7 5.8-2.9-1.6-6.3 6.1 2.3L16 2.5Z" />
      </Match>
    </Switch>
  </svg>
);
