import { createMemo, createResource, createSignal, For, Show } from 'solid-js';

import { Button, SectionHeading, Select } from '../../../components';
import { useAppState } from '../../../context';
import { localize, performResponse, translate } from '../../../helpers';
import config from '../../../data/dnd2024.json';
import { useDndLocale } from '../Dnd5/locale';
import { fetchTalents, learnTalent } from './api';

const TRANSLATION = {
  en: {
    title: 'Feats',
    remaining: 'Available feats',
    choose: 'Choose a feat',
    additional: 'Choose an additional feat',
    origin: 'Origin',
    general: 'General',
    epic: 'Epic',
    required: 'At least one score of 13 or higher',
    boost: 'Ability points',
    save: 'Learn feat'
  },
  ru: {
    title: 'Черты',
    remaining: 'Доступно черт',
    choose: 'Выберите черту',
    additional: 'Выберите дополнительную черту',
    origin: 'Происхождение',
    general: 'Общая',
    epic: 'Эпическая',
    required: 'Хотя бы одна характеристика должна быть 13 или выше',
    boost: 'Очки характеристик',
    save: 'Получить черту'
  },
  es: {
    title: 'Dotes',
    remaining: 'Dotes disponibles',
    choose: 'Elige una dote',
    additional: 'Elige una dote adicional',
    origin: 'Origen',
    general: 'General',
    epic: 'Épica',
    required: 'Al menos una característica de 13 o más',
    boost: 'Puntos de característica',
    save: 'Aprender dote'
  }
};

export const DndTalents = (props) => {
  const [talentId, setTalentId] = createSignal();

  const [appState] = useAppState();
  const currentLocale = useDndLocale();

  const i18n = createMemo(() => localize(TRANSLATION, currentLocale()));

  const character = () => props.character;
  const [talents] = createResource(
    () => `${character().id}:${character().level}`,
    async (key) => (await fetchTalents(appState.accessToken, key.split(':')[0])).talents
  );

  const selected = () => character().selected_talents || {};
  const remaining = () => character().available_talents + character().selected_additional_talents
    - Object.values(selected()).reduce((sum, count) => sum + count, 0);
  const available = createMemo(() => (talents() || []).filter((item) => item.multiple || !selected()[item.id]));
  const options = createMemo(() => Object.fromEntries(available().map((item) => [item.id, `${item.title} · ${i18n()[item.origin_value]}`])));
  const active = createMemo(() => available().find((item) => item.id === talentId()));
  const abilities = (slugs) => {
    const names = translate(config.abilities, currentLocale());
    return slugs?.map((slug) => names[slug]).join(', ');
  };

  const save = async () => {
    props.onPending(true);
    try {
      const result = await learnTalent(appState.accessToken, character().id, talentId(), remaining() <= 0);
      let reload;
      performResponse(
        result,
        function() { // eslint-disable-line solid/reactivity
          setTalentId(undefined);
          reload = props.onReloadCharacter();
        });
      await reload;
    } finally {
      props.onPending(false);
    }
  };

  return (
    <section class="leveling-dependent-fields" aria-busy={talents.loading}>
      <SectionHeading title={i18n().title} hint={`${i18n().remaining} · ${remaining()}`} />
      <Show when={talents()} fallback={<div class="loading">…</div>}>
        <For each={talents().filter((item) => selected()[item.id])}>
          {(item) =>
            <details class="dnd-option-group">
              <summary>{item.title}{selected()[item.id] > 1 && ` × ${selected()[item.id]}`}</summary>
              <div class="markdown-content" innerHTML={item.description} /> {/* eslint-disable-line solid/no-innerhtml */}
            </details>
          }
        </For>
        <Select
          searchable
          label={remaining() > 0 ? i18n().choose : i18n().additional}
          options={options()}
          value={talentId()}
          disabled={props.pending}
          onChange={setTalentId}
        />
        <Show when={active()}>
          {(item) =>
            <>
              <Show when={item().conditions?.ability?.length}>
                <p class="leveling-hint">{i18n().required} · {abilities(item().conditions.ability)}</p>
              </Show>
              <Show when={item().info?.rewrite?.leveling_ability_boosts}>
                {(count) =>
                  <p class="leveling-hint">
                    {i18n().boost} +{count()} {abilities(item().info.rewrite.ability_boosts)}
                  </p>
                }
              </Show>
              <div class="markdown-content" innerHTML={item().description} /> {/* eslint-disable-line solid/no-innerhtml */}
              <Button disabled={props.pending} onClick={save}>{i18n().save}</Button>
            </>
          }
        </Show>
      </Show>
    </section>
  );
};
