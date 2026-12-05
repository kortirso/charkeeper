import { createMemo, Show } from 'solid-js';
import { createStore } from 'solid-js/store';

import { Checkbox, Input, Select } from '../../../components';
import config from '../../../data/nimble.json';
import { useAppLocale } from '../../../context';
import { localize, translate } from '../../../helpers';

const TRANSLATION = {
  en: {
    ancestry: 'Ancestry',
    characterClass: 'Class',
    name: 'Character name',
    namePlaceholder: 'Vaelis, for example',
    showHomebrew: 'Allow Homebrew options',
    size: 'Size'
  },
  ru: {
    ancestry: 'Раса',
    characterClass: 'Класс',
    name: 'Имя персонажа',
    namePlaceholder: 'Например, Ваэлис',
    showHomebrew: 'Использовать варианты из Homebrews',
    size: 'Размер'
  },
  es: {
    ancestry: 'Ascendencia',
    characterClass: 'Clase',
    name: 'Nombre del personaje',
    namePlaceholder: 'Vaelis, por ejemplo',
    showHomebrew: 'Usar opciones de Homebrew',
    size: 'Tamaño'
  }
}

const DEFAULT_FORM = { name: '', size: 'medium', ancestry: undefined, main_class: undefined, skip_guide: true };

export const NimbleForm = (props) => {
  const [form, setForm] = createStore(DEFAULT_FORM);
  const [settings, setSettings] = createStore({ showHomebrew: true });

  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const ancestries = createMemo(() => settings.showHomebrew ? { ...config.ancestries, ...(props.homebrews?.nimble?.races || {}) } : config.ancestries);

  const changeForm = (payload) => {
    const attributes = { ...form, ...payload };
    setForm(attributes);
    props.onChangeData(attributes);
  }

  const changeAncestry = (value) => changeForm({ ancestry: value, size: ancestries()[value]?.size?.[0] || 'medium' });
  const sizes = createMemo(() => Object.fromEntries((ancestries()[form.ancestry]?.size || []).map((value) => [value, localize(config.sizes[value].name, locale())])));

  return (
    <>
      <Checkbox checked={settings.showHomebrew} label={i18n().showHomebrew} onChange={(checked) => setSettings({ showHomebrew: checked })} />
      <Input label={i18n().name} placeholder={i18n().namePlaceholder} value={form.name} onInput={(value) => changeForm({ name: value })} />
      <Select searchable label={i18n().ancestry} options={translate(ancestries(), locale(), true)} value={form.ancestry} onSelect={changeAncestry} />
      <Show when={Object.keys(sizes()).length > 1}>
        <Select label={i18n().size} options={sizes()} value={form.size} onSelect={(value) => changeForm({ size: value })} />
      </Show>
      <Select searchable label={i18n().characterClass} options={translate(config.classes, locale(), true)} value={form.main_class} onSelect={(value) => changeForm({ main_class: value })} />
    </>
  );
}
