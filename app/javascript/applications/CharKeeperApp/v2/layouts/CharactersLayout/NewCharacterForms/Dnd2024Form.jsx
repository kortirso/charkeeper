import { createMemo, createSignal, Show } from 'solid-js';
import { createStore } from 'solid-js/store';

import { Checkbox, Input, Select } from '../../../components';
import config from '../../../data/dnd2024.json';
import { useAppLocale, useAppState } from '../../../context';
import { localize, translate } from '../../../helpers';

import { BeyondImport } from './BeyondImport';

const TRANSLATION = {
  en: {
    alignment: 'Alignment',
    background: 'Background',
    characterClass: 'Class',
    file: 'D&D Beyond JSON file',
    heritage: 'Legacy',
    import: 'Import from D&D Beyond',
    name: 'Character name',
    namePlaceholder: 'Vaelis, for example',
    showHomebrew: 'Allow Homebrew options',
    size: 'Size',
    sizes: {
      small: 'Small',
      medium: 'Medium',
      large: 'Large'
    },
    species: 'Species'
  },
  ru: {
    alignment: 'Мировоззрение',
    background: 'Предыстория',
    characterClass: 'Класс',
    file: 'JSON-файл D&D Beyond',
    heritage: 'Наследие',
    import: 'Импортировать из D&D Beyond',
    name: 'Имя персонажа',
    namePlaceholder: 'Например, Ваэлис',
    showHomebrew: 'Использовать варианты из Homebrews',
    size: 'Размер',
    sizes: {
      small: 'Маленький',
      medium: 'Средний',
      large: 'Большой'
    },
    species: 'Вид'
  },
  es: {
    alignment: 'Alineamiento',
    background: 'Trasfondo',
    characterClass: 'Clase',
    file: 'Archivo JSON de D&D Beyond',
    heritage: 'Legado',
    import: 'Importar desde D&D Beyond',
    name: 'Nombre del personaje',
    namePlaceholder: 'Vaelis, por ejemplo',
    showHomebrew: 'Usar opciones de Homebrew',
    size: 'Tamaño',
    sizes: {
      small: 'Pequeño',
      medium: 'Mediano',
      large: 'Grande'
    },
    species: 'Especie'
  }
}

const DEFAULT_FORM = { name: '', species: undefined, legacy: undefined, size: undefined, background: undefined, main_class: undefined, alignment: 'neutral', skip_guide: true };

export const Dnd2024Form = (props) => {
  const [form, setForm] = createStore(DEFAULT_FORM);
  const [settings, setSettings] = createStore({ showHomebrew: true });
  const [importEnabled, setImportEnabled] = createSignal(false);

  const [appState] = useAppState();
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const currentLocale = createMemo(() => appState.providerLocales.dnd2024?.includes(`${locale()}-`) ? appState.providerLocales.dnd2024 : locale());
  const providerHomebrews = createMemo(() => props.homebrews?.dnd2024 || {});
  const species = createMemo(() => settings.showHomebrew ? { ...config.species, ...(providerHomebrews().races || {}) } : config.species);
  const backgrounds = createMemo(() => settings.showHomebrew ? { ...config.backgrounds, ...(providerHomebrews().backgrounds || {}) } : config.backgrounds);
  const classes = createMemo(() => settings.showHomebrew ? { ...config.classes, ...(providerHomebrews().classes || {}) } : config.classes);

  const changeForm = (payload) => {
    const attributes = { ...form, ...payload };
    setForm(attributes);
    props.onChangeData(attributes);
  }

  const changeSpecies = (value) => changeForm({ species: value, legacy: undefined, size: species()[value]?.sizes?.[0] });
  const sizeOptions = createMemo(() => Object.fromEntries((species()[form.species]?.sizes || []).map((value) => [value, i18n().sizes[value] || value])));

  return (
    <>
      <BeyondImport
        label={i18n().import}
        fileLabel={i18n().file}
        onChange={props.onChangeImport}
        onToggle={setImportEnabled}
      />
      <Show when={!importEnabled()}>
        <Checkbox checked={settings.showHomebrew} label={i18n().showHomebrew} onChange={(checked) => setSettings({ showHomebrew: checked })} />
        <Input label={i18n().name} placeholder={i18n().namePlaceholder} value={form.name} onInput={(value) => changeForm({ name: value })} />
        <Select searchable label={i18n().species} options={translate(species(), currentLocale(), true)} value={form.species} onSelect={changeSpecies} />
        <Show when={form.species}>
          <Show when={Object.keys(species()[form.species]?.legacies || {}).length > 0}>
            <Select label={i18n().heritage} options={translate(species()[form.species].legacies, currentLocale())} value={form.legacy} onSelect={(value) => changeForm({ legacy: value })} />
          </Show>
          <Show when={Object.keys(sizeOptions()).length > 1}>
            <Select label={i18n().size} options={sizeOptions()} value={form.size} onSelect={(value) => changeForm({ size: value })} />
          </Show>
        </Show>
        <Select searchable label={i18n().background} options={translate(backgrounds(), currentLocale(), true)} value={form.background} onSelect={(value) => changeForm({ background: value })} />
        <Select searchable label={i18n().characterClass} options={translate(classes(), currentLocale(), true)} value={form.main_class} onSelect={(value) => changeForm({ main_class: value })} />
        <Select label={i18n().alignment} options={translate(config.alignments, locale())} value={form.alignment} onSelect={(value) => changeForm({ alignment: value })} />
      </Show>
    </>
  );
}
