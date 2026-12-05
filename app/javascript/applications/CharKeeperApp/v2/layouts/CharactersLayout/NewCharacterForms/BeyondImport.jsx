import { createSignal, Show } from 'solid-js';

import { Checkbox, Input } from '../../../components';

export const BeyondImport = (props) => {
  const [enabled, setEnabled] = createSignal(false);

  const changeEnabled = (checked) => {
    setEnabled(checked);
    props.onToggle?.(checked);
    props.onChange({ use: checked, service: 'beyond' });
  }

  const readFile = (event) => {
    const file = event.currentTarget.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (loadEvent) => {
      try {
        const source = loadEvent.target.result.replace(/,([ \t\r\n]*[}\]])/g, '$1');
        props.onChange({ use: true, service: 'beyond', ...JSON.parse(source) });
      } catch (error) {
        console.error('Invalid JSON file format:', error.message);
      }
    };
    reader.readAsText(file);
  }

  return (
    <>
      <Checkbox checked={enabled()} label={props.label} onChange={changeEnabled} />
      <Show when={enabled()}>
        <Input type="file" accept=".json,application/json" label={props.fileLabel} onChange={readFile} />
      </Show>
    </>
  );
}
