import { createMemo } from 'solid-js';

import { CharacterIdentity } from '../../../layouts';
import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';
import config from '../../../data/dc20.json';

export const Dc20General = (props) => {
  const [locale] = useAppLocale();

  const description = createMemo(() => props.character.ancestries
    ?.map((ancestry) => config.ancestries[ancestry]?.name)
    .filter(Boolean)
    .map((name) => localize(name, locale()))
    .join(' · '));
  const additional = createMemo(() => {
    const name = config.classes[props.character.main_class]?.name;
    return name ? localize(name, locale()) : undefined;
  });

  return <CharacterIdentity {...props} description={description()} additional={additional()} />;
};
