import { Show, splitProps, createUniqueId } from 'solid-js';

import { Label } from '../../components';

export const TextArea = (props) => {
  const [local, rest] = splitProps(props, [
    'class', 'classList', 'containerClass', 'containerClassList', 'id', 'label', 'labelClass', 'onInput', 'hint'
  ]);

  const generatedId = createUniqueId();
  const inputId = () => local.id || generatedId;

  const onInput = (event) => local.onInput?.(event.currentTarget.value, event);

  return (
    <div
      class={['field', local.containerClass].filter(Boolean).join(' ')}
      classList={local.containerClassList}
    >
      <Show when={local.label}>
        <Label containerClass={local.labelClass} for={inputId()}>{local.label}</Label>
      </Show>
      <textarea
        {...rest}
        class={['textarea', local.class].filter(Boolean).join(' ')}
        classList={local.classList}
        id={inputId()}
        value={props.value}
        onInput={onInput}
      />
      <Show when={local.hint}>
        <span class="field-hint">{local.hint}</span>
      </Show>
    </div>
  );
};
