import { createMemo } from 'solid-js';
import { createStore } from 'solid-js/store';

import { Input, Select } from '../../../components';
import config from '../../../data/fallout.json';
import { useAppLocale } from '../../../context';
import { localize, translate } from '../../../helpers';

const TRANSLATION = {
  en: {
    name: 'Character name',
    namePlaceholder: 'Vaelis, for example',
    origin: 'Origin'
  },
  ru: {
    name: 'Имя персонажа',
    namePlaceholder: 'Например, Ваэлис',
    origin: 'Происхождение'
  },
  es: {
    name: 'Nombre del personaje',
    namePlaceholder: 'Vaelis, por ejemplo',
    origin: 'Origen'
  }
}

const DEFAULT_FORM = { name: '', origin: '', skip_guide: true };

export const FalloutForm = (props) => {
  const [form, setForm] = createStore(DEFAULT_FORM);

  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const changeForm = (payload) => {
    const attributes = { ...form, ...payload };
    setForm(attributes);
    props.onChangeData(attributes);
  }

  return (
    <>
      <Input label={i18n().name} placeholder={i18n().namePlaceholder} value={form.name} onInput={(value) => changeForm({ name: value })} />
      <Select label={i18n().origin} options={translate(config.origins, locale())} value={form.origin} onSelect={(value) => changeForm({ origin: value })} />
    </>
  );
}
