import { createMemo } from 'solid-js';

import { useAppLocale, useAppState } from '../../../context';
import { localize } from '../../../helpers';
import config from '../../../data/dnd5.json';
import modernConfig from '../../../data/dnd2024.json';

export const useDndLocale = () => {
  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const currentLocale = createMemo(() => {
    const variant = appState.providerLocales.dnd2024;
    return variant?.startsWith(`${locale()}-`) ? variant : locale();
  });

  return currentLocale;
};

export const dndDescription = (character, locale) => {
  if (character.provider === 'dnd2024') {
    const species = modernConfig.species[character.species];
    const name = character.legacy ? species?.legacies?.[character.legacy]?.name : species?.name;
    if (name) return localize(name, locale);
    return character.names?.legacy_name || character.names?.species_name;
  }

  const race = config.races[character.race];
  const name = race?.subraces?.[character.subrace]?.name || race?.name;
  return name && localize(name, locale);
};

export const dndClassNames = (character, locale) => {
  if (!character.classes) return character.names?.class_names || [];

  const classes = character.provider === 'dnd2024' ? modernConfig.classes : config.classes;
  return Object.keys(character.classes).map((slug, index) => {
    const name = classes[slug]?.name;
    return name ? localize(name, locale) : character.names?.class_names?.[index] || slug;
  });
};
