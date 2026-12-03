import { createMemo } from 'solid-js';

import { CharacterIdentity } from '../../../components';
import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';
import config from '../../../data/fallout.json';

export const FalloutGeneral = (props) => {
  const [locale] = useAppLocale();

  const description = createMemo(() => {
    const name = config.origins[props.character.origin]?.name;
    return name ? localize(name, locale()) : undefined;
  });

  return <CharacterIdentity {...props} description={description()} />;
};
