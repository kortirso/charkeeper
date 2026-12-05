import { createMemo, Show } from 'solid-js';
import { createStore } from 'solid-js/store';

import { Checkbox, Input, Select } from '../../../components';
import config from '../../../data/cosmere.json';
import { useAppLocale } from '../../../context';
import { localize, translate } from '../../../helpers';

const TRANSLATION = {
  en: {
    ancestry: 'Ancestry',
    cultures: 'Cultures (up to two)',
    culturesPlaceholder: 'Select cultures',
    limit: 'Limit options by setting',
    name: 'Character name',
    namePlaceholder: 'Vaelis, for example',
    path: 'Path',
    setting: 'Setting'
  },
  ru: {
    ancestry: 'Наследие',
    cultures: 'Культуры (не больше двух)',
    culturesPlaceholder: 'Выберите культуры',
    limit: 'Ограничить выбор рамками сеттинга',
    name: 'Имя персонажа',
    namePlaceholder: 'Например, Ваэлис',
    path: 'Путь',
    setting: 'Сеттинг'
  },
  es: {
    ancestry: 'Ascendencia',
    cultures: 'Culturas (hasta dos)',
    culturesPlaceholder: 'Seleccionar culturas',
    limit: 'Limitar opciones por ambientación',
    name: 'Nombre del personaje',
    namePlaceholder: 'Vaelis, por ejemplo',
    path: 'Senda',
    setting: 'Ambientación'
  }
}

const DEFAULT_FORM = { setting: '', name: '', ancestry: undefined, cultures: [], path: undefined, skip_guide: true };

export const CosmereForm = (props) => {
  const [form, setForm] = createStore(DEFAULT_FORM);
  const [settings, setSettings] = createStore({ limit: true });

  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const providerHomebrews = createMemo(() => props.homebrews?.cosmere || {});

  const changeForm = (payload) => {
    const attributes = { ...form, ...payload };
    setForm(attributes);
    props.onChangeData(attributes);
  }

  const available = (items) => {
    if (!settings.limit || !form.setting) return items;
    return Object.fromEntries(Object.entries(items).filter(([, item]) => {
      if (item.only && !item.only.includes(form.setting)) return false;
      if (item.except && item.except.includes(form.setting)) return false;
      return true;
    }));
  }

  const ancestries = createMemo(() => available({ ...config.ancestries, ...(providerHomebrews().ancestries || {}) }));
  const cultures = createMemo(() => available(providerHomebrews().cultures || {}));
  const paths = createMemo(() => available({ ...config.paths, ...(providerHomebrews().paths || {}) }));
  const cultureOptions = createMemo(() => translate(cultures(), locale(), true));

  return (
    <>
      <Checkbox checked={settings.limit} label={i18n().limit} onChange={(checked) => setSettings({ limit: checked })} />
      <Input label={i18n().name} placeholder={i18n().namePlaceholder} value={form.name} onInput={(value) => changeForm({ name: value })} />
      <Select searchable label={i18n().setting} options={translate(providerHomebrews().settings || {}, locale(), true)} value={form.setting} onSelect={(value) => changeForm({ setting: value, ancestry: undefined, cultures: [], path: undefined })} />
      <Show when={form.setting}>
        <Select searchable label={i18n().ancestry} options={translate(ancestries(), locale(), true)} value={form.ancestry} onSelect={(value) => changeForm({ ancestry: value })} />
        <Select
          multiple
          searchable
          label={i18n().cultures}
          maxSelected={2}
          options={cultureOptions()}
          placeholder={i18n().culturesPlaceholder}
          value={form.cultures}
          onSelect={(values) => changeForm({ cultures: values })}
        />
        <Select searchable label={i18n().path} options={translate(paths(), locale(), true)} value={form.path} onSelect={(value) => changeForm({ path: value })} />
      </Show>
    </>
  );
}
