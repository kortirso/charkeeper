import { createMemo, createSignal, Show } from 'solid-js';
import { createStore } from 'solid-js/store';

import { Input, Select } from '../../../components';
import config from '../../../data/dnd5.json';
import dnd2024Config from '../../../data/dnd2024.json';
import { useAppLocale } from '../../../context';
import { localize, translate } from '../../../helpers';

import { BeyondImport } from './BeyondImport';

const TRANSLATION = {
  en: {
    alignment: 'Alignment',
    ancestry: 'Species',
    characterClass: 'Class',
    file: 'D&D Beyond JSON file',
    heritage: 'Subspecies',
    import: 'Import from D&D Beyond',
    name: 'Character name',
    namePlaceholder: 'Vaelis, for example'
  },
  ru: {
    alignment: 'Мировоззрение',
    ancestry: 'Раса',
    characterClass: 'Класс',
    file: 'JSON-файл D&D Beyond',
    heritage: 'Подраса',
    import: 'Импортировать из D&D Beyond',
    name: 'Имя персонажа',
    namePlaceholder: 'Например, Ваэлис'
  },
  es: {
    alignment: 'Alineamiento',
    ancestry: 'Especie',
    characterClass: 'Clase',
    file: 'Archivo JSON de D&D Beyond',
    heritage: 'Subespecie',
    import: 'Importar desde D&D Beyond',
    name: 'Nombre del personaje',
    namePlaceholder: 'Vaelis, por ejemplo'
  }
}

const DEFAULT_FORM = { name: '', race: undefined, subrace: undefined, main_class: undefined, alignment: 'neutral' };

export const Dnd5Form = (props) => {
  const [form, setForm] = createStore(DEFAULT_FORM);
  const [importEnabled, setImportEnabled] = createSignal(false);

  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const changeForm = (payload) => {
    const attributes = { ...form, ...payload };
    setForm(attributes);
    props.onChangeData(attributes);
  }

  return (
    <>
      <BeyondImport
        label={i18n().import}
        fileLabel={i18n().file}
        onChange={props.onChangeImport}
        onToggle={setImportEnabled}
      />
      <Show when={!importEnabled()}>
        <Input label={i18n().name} placeholder={i18n().namePlaceholder} value={form.name} onInput={(value) => changeForm({ name: value })} />
        <Select searchable label={i18n().ancestry} options={translate(config.races, locale(), true)} value={form.race} onSelect={(value) => changeForm({ race: value, subrace: undefined })} />
        <Show when={form.race && Object.keys(config.races[form.race]?.subraces || {}).length > 0}>
          <Select label={i18n().heritage} options={translate(config.races[form.race].subraces, locale())} value={form.subrace} onSelect={(value) => changeForm({ subrace: value })} />
        </Show>
        <Select searchable label={i18n().characterClass} options={translate(config.classes, locale(), true)} value={form.main_class} onSelect={(value) => changeForm({ main_class: value })} />
        <Select label={i18n().alignment} options={translate(dnd2024Config.alignments, locale())} value={form.alignment} onSelect={(value) => changeForm({ alignment: value })} />
      </Show>
    </>
  );
}
