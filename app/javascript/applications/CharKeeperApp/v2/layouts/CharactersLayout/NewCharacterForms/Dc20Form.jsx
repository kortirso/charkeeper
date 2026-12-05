import { createEffect, createMemo, createSignal } from 'solid-js';
import { createStore } from 'solid-js/store';

import { Input, Select } from '../../../components';
import config from '../../../data/dc20.json';
import { useAppLocale, useAppState } from '../../../context';
import { apiRequest, localize, options, translate } from '../../../helpers';

import { Dc20AncestryBuilder } from './Dc20AncestryBuilder';

const TRANSLATION = {
  en: {
    characterClass: 'Class',
    name: 'Character name',
    namePlaceholder: 'Vaelis, for example'
  },
  ru: {
    characterClass: 'Класс',
    name: 'Имя персонажа',
    namePlaceholder: 'Например, Ваэлис'
  },
  es: {
    characterClass: 'Clase',
    name: 'Nombre del personaje',
    namePlaceholder: 'Vaelis, por ejemplo'
  }
}

const DEFAULT_FORM = { name: '', main_class: undefined, default_ancestry: undefined, ancestry_feats: {}, skip_guide: true };

const fetchAncestriesRequest = async (accessToken) => apiRequest({
  url: '/frontend/dc20/ancestries.json',
  options: options('GET', accessToken)
});

export const Dc20Form = (props) => {
  const [form, setForm] = createStore(DEFAULT_FORM);
  const [ancestryFeatures, setAncestryFeatures] = createSignal(undefined);

  const [locale] = useAppLocale();
  const [appState] = useAppState();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  createEffect(() => {
    if (ancestryFeatures() !== undefined || appState.accessToken === undefined) return;

    fetchAncestriesRequest(appState.accessToken).then((result) => {
      setAncestryFeatures(result.ancestries || []);
    });
  });

  const changeForm = (payload) => {
    const attributes = { ...form, ...payload };
    setForm(attributes);
    props.onChangeData(attributes);
  }

  return (
    <>
      <Input label={i18n().name} placeholder={i18n().namePlaceholder} value={form.name} onInput={(value) => changeForm({ name: value })} />
      <Select searchable label={i18n().characterClass} options={translate(config.classes, locale(), true)} value={form.main_class} onSelect={(value) => changeForm({ main_class: value })} />
      <Dc20AncestryBuilder features={ancestryFeatures()} value={form} onChange={changeForm} />
    </>
  );
}
