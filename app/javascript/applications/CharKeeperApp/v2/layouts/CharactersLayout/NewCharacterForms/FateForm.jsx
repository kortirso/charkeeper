import { createMemo } from 'solid-js';
import { createStore } from 'solid-js/store';

import { Input } from '../../../components';
import { useAppLocale } from '../../../context';
import { localize } from '../../../helpers';

const TRANSLATION = {
  en: {
    name: 'Character name',
    namePlaceholder: 'Vaelis, for example'
  },
  ru: {
    name: 'Имя персонажа',
    namePlaceholder: 'Например, Ваэлис'
  },
  es: {
    name: 'Nombre del personaje',
    namePlaceholder: 'Vaelis, por ejemplo'
  }
}

const FATE_DEFAULT_FORM = { name: '' }

export const FateForm = (props) => {
  const [form, setForm] = createStore(FATE_DEFAULT_FORM);

  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const changeForm = (payload) => {
    const attributes = { ...form, ...payload };
    setForm(attributes);
    props.onChangeData(attributes);
  }

  return (
    <>
      <Input
        label={i18n().name}
        placeholder={i18n().namePlaceholder}
        value={form.name}
        onInput={(value) => changeForm({ name: value })}
      />
    </>
  );
}
