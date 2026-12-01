import { createMemo } from 'solid-js';

import { CharacterIdentity } from '../../../layouts';
import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';
import config from '../../../data/dnd5.json';

export const Dnd5General = (props) => {
  const [locale] = useAppLocale();

  const description = createMemo(() => {
    const race = config.races[props.character.race];
    const name = race?.subraces?.[props.character.subrace]?.name || race?.name;
    return name ? localize(name, locale()) : undefined;
  });
  const additional = createMemo(() => Object.keys(props.character.classes || {})
    .map((item) => config.classes[item]?.name)
    .filter(Boolean)
    .map((name) => localize(name, locale()))
    .join(' · '));

  return <CharacterIdentity {...props} description={description()} additional={additional()} />;
};
