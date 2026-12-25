import { createMemo, createResource, createSignal, For, Show, batch } from 'solid-js';

import { Button, Checkbox, DisclosureCard, Input, Select } from '../../../components';
import { useAppLocale, useAppState } from '../../../context';
import { isSuccessResponse, localize, performResponse } from '../../../helpers';
import { updateCharacterAttributesRequest } from '../../../components/substances/character/api';
import { createWildForm, deleteWildForm, fetchWildForms, fetchWildTraits, updateWildForm } from './api';

const TRANSLATION = {
  en: {
    small: 'Small instead of Medium',
    rebirth: 'Phoenix Rebirth · Fire Elemental (+4 trait points)',
    confirmRebirth: 'Negate the incoming lethal damage and spend Phoenix Rebirth? Use this before deducting HP.',
    skill: 'Skill',
    expertise: 'Raise the first skill’s mastery limit',
    requiresDiscount: 'The extra trait point requires reduced cost.',
    form: 'Current form',
    natural: 'Natural form',
    name: 'Form name',
    add: 'Add wild form',
    save: 'Save',
    cancel: 'Cancel',
    remove: 'Delete form',
    activeDeleteNotice: 'The character will return to its natural form.',
    empty: 'No wild forms yet.',
    edit: 'Edit wild form',
    noTraits: 'No traits selected.',
    decrease: 'Decrease',
    increase: 'Increase',
    points: 'Trait points left',
    mana: 'Extra MP',
    hp: 'HP',
    discount: 'Use reduced cost',
    locked: 'Available until depleted or a long rest. Only the name can be changed.',
    mp: 'MP',
    groups: {
      wild: 'Wild form traits',
      beast: 'Beast traits'
    }
  },
  ru: {
    small: 'Маленький размер вместо среднего',
    rebirth: 'Возрождение феникса · огненный элементаль (+4 очка черт)',
    confirmRebirth: 'Отменить смертельный урон и потратить возрождение феникса? Выберите этот вариант до списания ОЗ.',
    skill: 'Навык',
    expertise: 'Повысить предел мастерства первого навыка',
    requiresDiscount: 'Дополнительное очко черт требует применения скидки.',
    form: 'Текущая форма',
    natural: 'Естественная форма',
    name: 'Название формы',
    add: 'Добавить дикую форму',
    save: 'Сохранить',
    cancel: 'Отменить',
    remove: 'Удалить форму',
    activeDeleteNotice: 'Персонаж вернётся в естественную форму.',
    empty: 'Диких форм пока нет.',
    edit: 'Редактировать дикую форму',
    noTraits: 'Способности пока не выбраны.',
    decrease: 'Уменьшить',
    increase: 'Увеличить',
    points: 'Осталось очков черт',
    mana: 'Доплата ОМ',
    hp: 'ОЗ',
    discount: 'Применить скидку',
    locked: 'Форма доступна до потери всех ОЗ или продолжительного отдыха. Можно изменить только имя.',
    mp: 'ОМ',
    groups: {
      wild: 'Способности дикой формы',
      beast: 'Звериные черты'
    }
  },
  es: {
    small: 'Tamaño pequeño en vez de mediano',
    rebirth: 'Renacimiento del fénix · elemental de fuego (+4 puntos de rasgo)',
    confirmRebirth: '¿Anular el daño letal y gastar Renacimiento del fénix? Elige esta opción antes de descontar PG.',
    skill: 'Habilidad',
    expertise: 'Aumentar el límite de la primera habilidad',
    requiresDiscount: 'El punto de rasgo adicional requiere el coste reducido.',
    form: 'Forma actual',
    natural: 'Forma natural',
    name: 'Nombre de la forma',
    add: 'Añadir forma salvaje',
    save: 'Guardar',
    cancel: 'Cancelar',
    remove: 'Eliminar forma',
    activeDeleteNotice: 'El personaje volverá a su forma natural.',
    empty: 'Aún no hay formas salvajes.',
    edit: 'Editar forma salvaje',
    noTraits: 'No hay rasgos seleccionados.',
    decrease: 'Disminuir',
    increase: 'Aumentar',
    points: 'Puntos de rasgo restantes',
    mana: 'PM adicionales',
    hp: 'PV',
    discount: 'Usar coste reducido',
    locked: 'Disponible hasta perder todos los PV o completar un descanso largo. Solo puedes cambiar el nombre.',
    mp: 'PM',
    groups: {
      wild: 'Rasgos de forma salvaje',
      beast: 'Rasgos bestiales'
    }
  }
};

const WildFormEditor = (props) => {
  const [name, setName] = createSignal(props.form.name || ''); // eslint-disable-line solid/reactivity
  const [counts, setCounts] = createSignal(props.form.data?.ancestry_features || {}); // eslint-disable-line solid/reactivity

  const [small, setSmall] = createSignal(Boolean(props.form.data?.small)); // eslint-disable-line solid/reactivity
  const [rebirth, setRebirth] = createSignal(Boolean(props.form.data?.rebirth)); // eslint-disable-line solid/reactivity
  const [mana, setMana] = createSignal(props.form.data?.additional_mana || 0); // eslint-disable-line solid/reactivity
  const [skills, setSkills] = createSignal(props.form.data?.skill_choices || []); // eslint-disable-line solid/reactivity
  const skillOptions = createMemo(() => Object.fromEntries(props.skills
    .filter((item) => ['acrobatics', 'athletics', 'awareness', 'intimidation', 'stealth', 'survival'].includes(item.slug))
    .map((item) => [item.slug, item.name])
  ));
  const skillSlots = createMemo(() => Array.from({ length: (counts().skillful || 0) * 2 }, (_, index) => index));
  const skillChoices = () => skillSlots().map((index) => skills()[index] || 'acrobatics');
  const locked = () => props.form.data?.available;
  const traits = () => Object.values(props.groups).flat();
  const count = (trait) => counts()[trait.slug] || 0;
  const remaining = createMemo(() => {
    const values = counts();
    const budget = rebirth() ? 6 : 2 + mana() + props.extraTraits;
    return budget - traits().reduce((sum, item) => sum + (values[item.slug] || 0) * item.price, 0);
  });
  const maxHealth = () => 3 + (rebirth() ? 0 : mana()) + (counts().healthy || 0);
  const spent = (keys) => {
    const values = counts();
    return keys.reduce((sum, key) => sum + (values[key] || 0), 0);
  };
  const meetsRequirements = (trait, extra = 0) => {
    const { requires, per_trait, max } = trait.info || {};
    if (requires && requires !== 'natural_weapon' && !counts()[requires]) return false;
    if (per_trait && count(trait) + extra > (counts()[per_trait] || 0)) return false;
    if (max && count(trait) + extra > max) return false;
    const defenses = ['area_defensive', 'precise_defensive'];
    const sizes = ['tiny_size', 'large_size'];
    if (defenses.includes(trait.slug) && spent(defenses) + extra > 4) return false;
    return !sizes.includes(trait.slug) || spent(sizes) + extra <= 1;
  };
  const canAdd = (trait) => remaining() >= trait.price && meetsRequirements(trait, 1);
  const valid = () => locked() || (remaining() >= 0 && traits().every((item) => !count(item) || meetsRequirements(item)));
  const change = (trait, amount) => setCounts((current) => {
    const next = { ...current };
    const total = count(trait) + amount;
    if (total > 0) next[trait.slug] = total;
    else delete next[trait.slug];
    return next;
  });

  const save = (event) => {
    event.preventDefault();
    if (props.pending || !name().trim() || !valid()) return;

    const changes = locked() ? {} : {
      ancestry_features: counts(), additional_mana: rebirth() ? 0 : mana(), skill_choices: skillChoices(),
      small: small(), rebirth: rebirth()
    };
    props.onSave({ name: name().trim(), ...changes });
  };

  return (
    <form class="form-panel" onSubmit={save}>
      <Input label={props.i18n.name} value={name()} maxLength={50} onInput={setName} required />
      <Show when={!counts().tiny_size && !counts().large_size}>
        <Checkbox checked={small()} disabled={locked()} label={props.i18n.small} onChange={setSmall} />
      </Show>
      <Show when={props.phoenix || rebirth()}>
        <Checkbox checked={rebirth()} disabled={locked()} label={props.i18n.rebirth} onChange={setRebirth} />
      </Show>
      <Show when={locked()} fallback={!rebirth() &&
        <div class="dc20-ancestry-stepper">
          <span>{props.i18n.mana}</span>
          <Button size="small" variant="secondary" disabled={!mana()} aria-label={props.i18n.decrease} onClick={() => setMana(mana() - 1)}>−</Button>
          <span>{mana()}</span>
          <Button size="small" variant="secondary" disabled={mana() >= props.maxMana - 1} aria-label={props.i18n.increase} onClick={() => setMana(mana() + 1)}>+</Button>
        </div>
      }>
        <p class="dc20-detail">{props.i18n.locked}</p>
      </Show>
      <p class="dc20-detail">{props.i18n.points}: {remaining()} · {props.i18n.hp}: {maxHealth()}</p>
      <Show when={!rebirth() && remaining() < props.extraTraits}>
        <p class="dc20-detail">{props.i18n.requiresDiscount}</p>
      </Show>
      <For each={Object.entries(props.groups)}>
        {([group, traits]) =>
          <details class="dc20-option-group">
            <summary>
              <span>{props.i18n.groups[group] || group}</span>
              <span class="dc20-option-group-count">{traits.reduce((total, trait) => total + count(trait), 0)}</span>
            </summary>
            <div class="dc20-option-group-content">
              <For each={traits}>
                {(trait) =>
                  <div class="dc20-ancestry-feature">
                    <Show
                      when={trait.info?.multiple}
                      fallback={
                        <Checkbox
                          checked={count(trait) > 0}
                          disabled={locked() || (!count(trait) && !canAdd(trait))}
                          label={`${trait.title} (${trait.price})`}
                          onChange={(checked) => change(trait, checked ? 1 : -1)}
                        />
                      }
                    >
                      <div class="dc20-ancestry-stepper">
                        <Button size="small" variant="secondary" disabled={locked() || !count(trait)} aria-label={`${props.i18n.decrease} ${trait.title}`} onClick={() => change(trait, -1)}>−</Button>
                        <span>{count(trait)}</span>
                        <Button size="small" variant="secondary" disabled={locked() || !canAdd(trait)} aria-label={`${props.i18n.increase} ${trait.title}`} onClick={() => change(trait, 1)}>+</Button>
                        <span>{trait.title} ({trait.price})</span>
                      </div>
                    </Show>
                    <div class="dc20-ancestry-feature-description markdown-content" innerHTML={trait.description} /> {/* eslint-disable-line solid/no-innerhtml */}
                  </div>
                }
              </For>
            </div>
          </details>
        }
      </For>
      <For each={skillSlots()}>
        {(index) =>
          <Select
            label={`${props.i18n.skill} ${index + 1}`}
            options={index % 2 ? { ...skillOptions(), expertise: props.i18n.expertise } : skillOptions()}
            value={skillChoices()[index]}
            disabled={locked()}
            onSelect={(value) => setSkills(skillChoices().map((key, slot) => slot === index ? value : key))}
          />
        }
      </For>
      <div class="form-actions">
        <Button variant="ghost" disabled={props.pending} onClick={props.onCancel}>{props.i18n.cancel}</Button>
        <Button type="submit" disabled={props.pending || !name().trim() || !valid()}>{props.i18n.save}</Button>
      </div>
    </form>
  );
};

const WildFormTraits = (props) => {
  const count = (trait) => props.form.data?.ancestry_features?.[trait.slug] || 0;
  const selected = createMemo(() => props.traits.filter((trait) => count(trait) > 0));

  return (
    <Show when={selected().length} fallback={<p class="dc20-detail">{props.empty}</p>}>
      <ul class="dc20-wild-form-traits">
        <For each={selected()}>
          {(trait) =>
            <li class="dc20-option-row">
              <span>{trait.title}</span>
              <Show when={count(trait) > 1}><span class="dc20-option-group-count">×{count(trait)}</span></Show>
            </li>
          }
        </For>
      </ul>
    </Show>
  );
};

export const Dc20WildForms = (props) => {
  const [expandedIds, setExpandedIds] = createSignal([]);
  const [editing, setEditing] = createSignal();
  const [pending, setPending] = createSignal(false);

  const [appState] = useAppState();
  const [locale] = useAppLocale();

  const [discount, setDiscount] = createSignal(false);
  const [forms, { mutate: setForms, refetch: refreshForms }] = createResource(() => props.character.id, async (id) => (
    (await fetchWildForms(appState.accessToken, id)).wild_forms
  ));
  const [traits] = createResource(async () => (await fetchWildTraits(appState.accessToken)).features);

  const i18n = createMemo(() => localize(TRANSLATION, locale()));

  const groups = createMemo(() => {
    const available = (traits() || []).filter((trait) => trait.price >= 0 && trait.slug !== 'natural_weapon');
    const grouped = {};

    for (const trait of available.sort((left, right) => left.price - right.price || left.title.localeCompare(right.title))) {
      const group = trait.origin === 'ancestry' ? 'beast' : 'wild';
      (grouped[group] ||= []).push(trait);
    }
    return grouped;
  });

  const phoenix = () => props.character.features.find((item) => item.slug === 'master_phoenix');
  const cost = (form) => {
    if (form.data.available || form.data.rebirth) return 0;
    const reduction = props.character.main_class === 'druid' && props.character.level >= 5 ? 2 : 1;
    return Math.max(0, 1 + (form.data.additional_mana || 0) - (discount() ? reduction : 0));
  };

  const choices = createMemo(() => ({ natural: i18n().natural, ...Object.fromEntries(
    (forms() || []).map((form) => [form.id, {
      label: `${form.name}${form.data.rebirth ? ` · ${i18n().rebirth}` : ''} · ${form.data.health.current}/${form.data.health.max} ${i18n().hp} · ${cost(form)} ${i18n().mp}`,
      disabled: Boolean(props.character.conditions_v2?.unconscious) || cost(form) > props.character.mana_points.current
        || (!form.data.available && form.data.rebirth && phoenix()?.used_count !== 0)
        || (!form.data.available && form.data.requires_discount && !discount())
    }])
  ) }));

  const loading = () => forms() === undefined || traits() === undefined;

  const isExpanded = (id) => expandedIds().includes(id);
  const toggleForm = (id) => setExpandedIds((current) => current.includes(id)
    ? current.filter((value) => value !== id)
    : [...current, id]);

  const switchForm = async (value) => {
    const form = forms().find((item) => item.id === value);
    if (form?.data.rebirth && !form.data.available && !window.confirm(i18n().confirmRebirth)) return;

    setPending(true);
    const result = await updateCharacterAttributesRequest(appState.accessToken, 'dc20', props.character.id, {
      wild_form: value === 'natural' ? null : value, reduced_cost: discount()
    });

    if (result.character) {
      setDiscount(false);
      await Promise.all([props.onReloadCharacter(), refreshForms()]);
    }
    setPending(false);
  };

  const saveForm = async (payload) => {
    if (pending()) return;

    const id = editing().id;
    const characterId = props.character.id;

    setPending(true);
    const result = id
      ? await updateWildForm(appState.accessToken, characterId, id, payload)
      : await createWildForm(appState.accessToken, characterId, payload);

    performResponse(result, () => {
      batch(() => {
        setForms((current) => id
          ? current.map((form) => form.id === id ? result.wild_form : form)
          : [result.wild_form, ...current]);
        setEditing(undefined);
      });
    });
    if (result.wild_form && id && id === props.character.wild_form) await props.onReloadCharacter();
    setPending(false);
  };

  const removeForm = async (form) => {
    if (pending()) return;

    const active = form.id === props.character.wild_form;
    const question = `${i18n().remove} «${form.name}»?`;
    if (!window.confirm(active ? `${question} ${i18n().activeDeleteNotice}` : question)) return;

    setPending(true);
    const result = await deleteWildForm(appState.accessToken, props.character.id, form.id);

    if (isSuccessResponse(result)) {
      batch(() => {
        setForms((current) => current.filter((item) => item.id !== form.id));
        setExpandedIds((current) => current.filter((id) => id !== form.id));
      });
      await props.onReloadCharacter();
    }
    setPending(false);
  };

  return (
    <section class="wild-forms" aria-busy={loading()}>
      <Show when={!loading()} fallback={<div class="loading">…</div>}>
        <Show
          when={!editing()}
          fallback={
            <WildFormEditor
              form={editing()}
              groups={groups()}
              skills={props.character.skills}
              phoenix={phoenix()}
              maxMana={props.character.wild_form_limits.mana}
              extraTraits={props.character.wild_form_limits.extra_traits}
              i18n={i18n()}
              pending={pending()}
              onSave={saveForm}
              onCancel={() => setEditing(undefined)}
            />
          }
        >
          <Show when={!props.character.wild_form_discount_used && forms()?.some((form) => !form.data.available && !form.data.rebirth)}>
            <Checkbox checked={discount()} label={i18n().discount} onChange={setDiscount} />
          </Show>
          <Show when={!discount() && forms()?.some((form) => !form.data.available && form.data.requires_discount)}>
            <p class="dc20-detail">{i18n().requiresDiscount}</p>
          </Show>
          <Select
            label={i18n().form}
            options={choices()}
            value={props.character.wild_form || 'natural'}
            disabled={pending()}
            onSelect={switchForm}
          />
          <Button class="responsive-action" disabled={pending()} onClick={() => setEditing({})}>{i18n().add}</Button>
          <Show when={forms().length > 0} fallback={<p class="empty-state">{i18n().empty}</p>}>
            <div class="feat-list">
              <For each={forms()}>
                {(form) =>
                  <DisclosureCard
                    title={form.name}
                    expanded={isExpanded(form.id)}
                    disabled={pending()}
                    editLabel={`${i18n().edit} «${form.name}»`}
                    deleteLabel={`${i18n().remove} «${form.name}»`}
                    onToggle={() => toggleForm(form.id)}
                    onEdit={() => setEditing(form)}
                    onDelete={() => removeForm(form)}
                  >
                    <WildFormTraits form={form} traits={traits()} empty={i18n().noTraits} />
                  </DisclosureCard>
                }
              </For>
            </div>
          </Show>
        </Show>
      </Show>
    </section>
  );
};
