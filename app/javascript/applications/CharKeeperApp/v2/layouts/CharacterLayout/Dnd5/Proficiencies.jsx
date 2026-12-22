import { createMemo, createResource, For, Show } from 'solid-js';

import { CharacterLanguages, Checkbox } from '../../../components';
import { localize, sortByName, translate } from '../../../helpers';
import { useAppState } from '../../../context';
import { fetchAvailableItemsRequest } from '../../../components/substances/equipment/api';
import config from '../../../data/dnd5.json';
import modernConfig from '../../../data/dnd2024.json';
import { useDndLocale } from './locale';
import { createDndUpdate } from './update';

const TRANSLATION = {
  en: {
    fighting: 'Fighting styles',
    mastery: 'Weapon mastery',
    weapons: 'Weapon groups',
    armor: 'Armor and shields',
    shield: 'Shields',
    tools: 'Artisan’s tools',
    music: 'Musical instruments'
  },
  ru: {
    fighting: 'Боевые стили',
    mastery: 'Оружейное мастерство',
    weapons: 'Группы оружия',
    armor: 'Доспехи и щиты',
    shield: 'Щиты',
    tools: 'Инструменты ремесленников',
    music: 'Музыкальные инструменты'
  },
  es: {
    fighting: 'Estilos de combate',
    mastery: 'Maestría de armas',
    weapons: 'Grupos de armas',
    armor: 'Armaduras y escudos',
    shield: 'Escudos',
    tools: 'Herramientas artesanales',
    music: 'Instrumentos musicales'
  }
};

export const DndProficiencies = (props) => {
  const [appState] = useAppState();

  const currentLocale = useDndLocale();
  const { update, pending } = createDndUpdate(props);

  const [items] = createResource(() => props.character.provider, async (provider) =>
    (await fetchAvailableItemsRequest(appState.accessToken, provider)).items
  );

  const i18n = createMemo(() => localize(TRANSLATION, currentLocale()));

  const weapons = createMemo(() => translate({ light: config.weaponSkills.light, martial: config.weaponSkills.martial }, currentLocale()));
  const choices = createMemo(() => sortByName(items() || [], currentLocale()));
  const matching = (filter) => Object.fromEntries(choices().filter(filter).map((item) => [item.slug, item.name]));

  const Group = (group) => {
    const values = () => props.character[group.field] || [];
    const slugs = createMemo(() => Object.keys(group.options));
    const selected = () => slugs().filter((slug) => values().includes(slug)).length;
    const toggle = (slug, checked) => update({
      [group.field]: checked ? [...values(), slug] : values().filter((item) => item !== slug)
    });

    return (
      <details class="dnd-option-group">
        <summary>{group.title}<span>{selected()} / {slugs().length}</span></summary>
        <div class="dnd-choices">
          <For each={slugs()}>
            {(slug) =>
              <Checkbox
                label={group.options[slug]}
                checked={values().includes(slug)}
                disabled={pending()}
                onChange={(checked) => toggle(slug, checked)}
              />
            }
          </For>
        </div>
      </details>
    );
  };

  return (
    <section class="dnd-panel" aria-busy={items.loading}>
      <CharacterLanguages character={props.character} languages={modernConfig.languages} onReplaceCharacter={props.onReplaceCharacter} />
      <Show when={props.character.provider === 'dnd2024'}>
        <Group title={i18n().fighting} field="selected_feats" options={translate(modernConfig.feats.fighting, currentLocale(), true)} />
        <Group title={i18n().mastery} field="weapon_mastery" options={translate(modernConfig.weaponMasteries, currentLocale(), true)} />
      </Show>
      <Group title={i18n().weapons} field="weapon_core_skills" options={weapons()} />
      <Group title={i18n().armor} field="armor_proficiency" options={{ ...translate(config.armorSkills, currentLocale()), shield: i18n().shield }} />
      <Show when={items()} fallback={<div class="loading">…</div>}>
        <For each={Object.keys(weapons())}>
          {(skill) =>
            <Group title={weapons()[skill]} field="weapon_skills" options={matching((item) => item.info?.weapon_skill === skill)} />
          }
        </For>
        <Group title={i18n().tools} field="tools" options={matching((item) => item.kind === 'tools')} />
        <Group title={i18n().music} field="music" options={matching((item) => item.kind === 'music')} />
      </Show>
    </section>
  );
};
