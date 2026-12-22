import { createMemo } from 'solid-js';

import { SectionHeading, Select } from '../../../components';
import { localize, translate } from '../../../helpers';
import config from '../../../data/dnd2024.json';
import { useDndLocale } from '../Dnd5/locale';
import { createDndUpdate } from '../Dnd5/update';

const TRANSLATION = {
  en: {
    title: 'Wild shape',
    known: 'Known forms',
    active: 'Active form',
    natural: 'Natural form',
    rating: 'CR'
  },
  ru: {
    title: 'Дикий облик',
    known: 'Доступные дикие формы',
    active: 'Активная форма',
    natural: 'Естественная форма',
    rating: 'ПО'
  },
  es: {
    title: 'Forma salvaje',
    known: 'Formas conocidas',
    active: 'Forma activa',
    natural: 'Forma natural',
    rating: 'VD'
  }
};

export const DndWildShapes = (props) => {
  const { update, pending } = createDndUpdate(props);

  const currentLocale = useDndLocale();
  const i18n = createMemo(() => localize(TRANSLATION, currentLocale()));

  const known = () => props.character.selected_beastforms || [];
  const active = () => props.character.beastform || 'natural';
  const forms = createMemo(() => {
    const names = translate(config.beastforms, currentLocale(), true);
    return Object.fromEntries(Object.entries(names).map(([slug, name]) => {
      const rating = config.beastforms[slug].tier;
      return [slug, `${name} · ${i18n().rating} ${rating > 0 && rating < 1 ? `1/${1 / rating}` : rating}`];
    }));
  });

  const choices = createMemo(() => ({
    natural: i18n().natural,
    ...Object.fromEntries(Object.entries(forms()).filter(([slug]) => known().includes(slug) || active() === slug))
  }));

  const changeKnown = (values) => update({
    selected_beastforms: values,
    ...(active() !== 'natural' && !values.includes(active()) ? { beastform: null } : {})
  });

  return (
    <section class="character-stat-section">
      <SectionHeading title={i18n().title} variant="stat" />
      <Select multiple searchable label={i18n().known} options={forms()} value={known()} disabled={pending()} onChange={changeKnown} />
      <Select
        label={i18n().active}
        options={choices()}
        value={active()}
        disabled={pending()}
        onChange={(value) => update({ beastform: value === 'natural' ? null : value })}
      />
    </section>
  );
};
