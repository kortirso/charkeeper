import { createSignal, createUniqueId, Show } from 'solid-js';

import { ChevronDown, Close, Edit } from '../../assets';

export const DisclosureCard = (props) => {
  const [open, setOpen] = createSignal(false);

  const expanded = () => props.expanded ?? open();
  const toggle = () => props.onToggle ? props.onToggle() : setOpen(!open());

  const contentId = createUniqueId();

  return (
    <article class="feat-card" classList={{ expanded: expanded(), passive: props.passive }}>
      <div class="disclosure-card-heading">
        <button
          type="button"
          class="disclosure-card-toggle"
          aria-expanded={expanded()}
          aria-controls={contentId}
          onClick={toggle}
        >
          <span>{props.title}</span>
          <ChevronDown class="disclosure-chevron" />
        </button>
        {props.actions}
        <Show when={props.onEdit}>
          <button
            type="button"
            class="disclosure-card-action"
            aria-label={props.editLabel}
            title={props.editLabel}
            disabled={props.disabled}
            onClick={() => props.onEdit()}
          ><Edit size={18} /></button>
        </Show>
        <Show when={props.onDelete}>
          <button
            type="button"
            class="disclosure-card-action disclosure-card-delete"
            aria-label={props.deleteLabel}
            title={props.deleteLabel}
            disabled={props.disabled}
            onClick={() => props.onDelete()}
          ><Close size={20} /></button>
        </Show>
      </div>
      <div id={contentId} hidden={!expanded()}>
        <Show when={expanded()}>
          <div class="feat-content">{props.children}</div>
        </Show>
      </div>
    </article>
  );
};
