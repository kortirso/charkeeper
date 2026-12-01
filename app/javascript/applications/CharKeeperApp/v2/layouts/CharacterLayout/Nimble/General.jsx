import { createMemo } from 'solid-js';

import { CharacterIdentity } from '../../../layouts';
import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';
import config from '../../../data/nimble.json';

export const NimbleGeneral = (props) => {
  const [locale] = useAppLocale();

  const additional = createMemo(() => {
    const name = config.classes[props.character.main_class]?.name;
    return name ? localize(name, locale()) : undefined;
  });

  return <CharacterIdentity {...props} description={props.character.names?.ancestry_name} additional={additional()} />;
};
