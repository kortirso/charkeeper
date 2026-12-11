import { batch, createMemo, createSignal, Show, untrack } from 'solid-js';
import { createStore } from 'solid-js/store';

import { Button, Checkbox, createSheet, Equipment, Input, Select } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { apiRequest, localize, options, performResponse } from '../../../helpers';

const TRANSLATION = {
  en: {
    addCustom: 'Create custom item',
    attacks: 'Attacks',
    back: 'Back',
    damage: 'Damage',
    damageBonus: 'Add damage bonus',
    classic: 'Classic (1920s–1930s)',
    create: 'Create and add',
    distance: 'Range',
    gaslight: 'Gaslight (1890s)',
    item: 'Item',
    kind: 'Kind',
    modern: 'Modern',
    name: 'Name',
    skill: 'Skill',
    weapon: 'Weapon'
  },
  ru: {
    addCustom: 'Создать свой предмет',
    attacks: 'Атаки',
    back: 'Назад',
    damage: 'Урон',
    damageBonus: 'Добавлять бонус урона',
    classic: 'Классика (1920–1930-е)',
    create: 'Создать и добавить',
    distance: 'Дистанция',
    gaslight: 'Газовый свет (1890-е)',
    item: 'Предмет',
    kind: 'Тип',
    modern: 'Современность',
    name: 'Название',
    skill: 'Навык',
    weapon: 'Оружие'
  },
  es: {
    addCustom: 'Crear objeto propio',
    attacks: 'Ataques',
    back: 'Volver',
    damage: 'Daño',
    damageBonus: 'Añadir bonificación de daño',
    classic: 'Clásica (décadas de 1920–1930)',
    create: 'Crear y añadir',
    distance: 'Alcance',
    gaslight: 'Luz de gas (década de 1890)',
    item: 'Objeto',
    kind: 'Tipo',
    modern: 'Moderna',
    name: 'Nombre',
    skill: 'Habilidad',
    weapon: 'Arma'
  }
};

const createCustomItemRequest = async (accessToken, characterId, payload) => apiRequest({
  url: `/frontend/cthulhu7/characters/${characterId}/items/load.json`,
  options: options('POST', accessToken, { item: payload })
});

export const Cthulhu7Equipment = (props) => {
  const [reloadToken, setReloadToken] = createSignal(0);
  const [form, setForm] = createStore({
    attacks: 1,
    damage: '',
    distance: '',
    kind: 'item',
    name: '',
    skill: 'fighting',
    with_damage_bonus: false
  });

  const { Sheet, openSheet, closeSheet } = createSheet();
  const [appState] = useAppState();
  const [locale] = useAppLocale();

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const kinds = createMemo(() => ({ item: i18n().item, weapon: i18n().weapon }));
  const skills = createMemo(() => Object.fromEntries(
    (props.character.skills || []).map((skill) => [skill.slug, skill.name])
  ));
  const filters = createMemo(() => [
    { id: 'gaslight', icon: 'item', label: '1890s', title: i18n().gaslight, callback: (item) => item.info?.eras?.includes('gaslight') },
    { id: 'classic', icon: 'item', label: '20s', title: i18n().classic, callback: (item) => item.info?.eras?.includes('classic') },
    { id: 'modern', icon: 'item', label: 'NOW', title: i18n().modern, callback: (item) => item.info?.eras?.includes('modern') }
  ]);

  const resetForm = () => setForm({
    attacks: 1,
    damage: '',
    distance: '',
    kind: 'item',
    name: '',
    skill: 'fighting',
    with_damage_bonus: false
  });

  const createCustomItem = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) return;

    const createdKind = form.kind;
    const payload = form.kind === 'weapon'
      ? {
          name: form.name.trim(),
          kind: form.kind,
          info: {
            attacks: Number(form.attacks),
            damage: form.damage,
            distance: form.distance,
            skill: form.skill,
            with_damage_bonus: form.with_damage_bonus
          }
        }
      : { name: form.name.trim(), kind: form.kind };

    const result = await createCustomItemRequest(appState.accessToken, props.character.id, payload);
    performResponse(
      result,
      function() {
        untrack(() => {
          batch(() => {
            setReloadToken((value) => value + 1);
            resetForm();
            closeSheet();
          });
          props.onReloadCharacter?.(createdKind);
        });
      }
    );
  };

  return (
    <>
      <Equipment
        {...props}
        withPrice
        withWeight
        header={<Button class="responsive-action" onClick={openSheet}>{i18n().addCustom}</Button>}
        itemFilters={filters()}
        reloadToken={reloadToken()}
      />
      <Sheet title={i18n().addCustom} closeLabel={i18n().back}>
        <form class="equipment-custom-form" onSubmit={createCustomItem}>
          <Input label={i18n().name} value={form.name} onInput={(value) => setForm('name', value)} required />
          <Select label={i18n().kind} options={kinds()} value={form.kind} onChange={(value) => setForm('kind', value)} />
          <Show when={form.kind === 'weapon'}>
            <Select searchable label={i18n().skill} options={skills()} value={form.skill} onChange={(value) => setForm('skill', value)} />
            <div class="equipment-custom-form-grid">
              <Input label={i18n().damage} placeholder="1d6" value={form.damage} onInput={(value) => setForm('damage', value)} required />
              <Input label={i18n().distance} placeholder="50 m" value={form.distance} onInput={(value) => setForm('distance', value)} required />
              <Input type="number" min="1" max="20" label={i18n().attacks} value={form.attacks} onInput={(value) => setForm('attacks', value)} required />
            </div>
            <Checkbox
              label={i18n().damageBonus}
              checked={form.with_damage_bonus}
              onChange={(value) => setForm('with_damage_bonus', value)}
            />
          </Show>
          <div class="form-actions">
            <Button disabled={!form.name.trim()} onClick={createCustomItem}>{i18n().create}</Button>
          </div>
        </form>
      </Sheet>
    </>
  );
};
