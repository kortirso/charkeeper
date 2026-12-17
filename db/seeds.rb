# frozen_string_literal: true

require 'csv'

spells = CSV.parse(File.read(Rails.root.join('db/data/dnd2024/spells.csv')), headers: false, col_sep: ';')
spells.map! do |spell|
  {
    type: 'Dnd2024::Spell',
    slug: spell[1],
    name: {
      en: spell[2],
      ru: spell[3]
    },
    data: {
      level: spell[0].to_i,
      school: spell[4],
      available_for: spell[6].split(','),
      source: spell[5]
    },
    available_for: spell[6].split(',')
  }
end
Dnd2024::Spell.upsert_all(spells)

spells = CSV.parse(File.read(Rails.root.join('db/data/dnd5/spells.csv')), headers: false, col_sep: ';')
spells.map! do |spell|
  {
    type: 'Dnd5::Spell',
    slug: spell[1],
    name: {
      en: spell[2],
      ru: spell[3]
    },
    data: {
      level: spell[0].to_i,
      school: spell[4],
      available_for: spell[6].split(','),
      source: spell[5]
    },
    available_for: spell[6].split(',')
  }
end
Dnd5::Spell.upsert_all(spells)

items = CSV.parse(File.read(Rails.root.join('db/data/dnd5/items.csv')), headers: false, col_sep: ';')
items.map! do |item|
  {
    kind: item[0],
    slug: item[1],
    name: {
      en: item[2],
      ru: item[3]
    },
    data: {
      price: item[4].to_i,
      weight: item[5].to_f
    }
  }
end
Dnd5::Item.upsert_all(items)

items = CSV.parse(File.read(Rails.root.join('db/data/daggerheart/items.csv')), headers: false, col_sep: ';')
items.map! do |item|
  {
    kind: item[0],
    slug: item[1],
    name: {
      en: item[2],
      ru: item[3]
    }
  }
end
Daggerheart::Item.upsert_all(items)

# виды урона оружия
# колющий - pierce
# рубящий - slash
# дробящий - bludge

# свойства оружия
# ближний бой - melee
# метательное - thrown
# дальний бой - range

# фехтовальное - finesse
# лёгкое - light
# тяжёлое - heavy
# универсальное - versatile
# двуручное - 2handed
# досягаемость - reach
# перезарядка - reload

Dir[File.join(Rails.root.join('db/data/dnd5/features/*.json'))].each do |filename|
  puts "seeding - #{filename}"
  JSON.parse(File.read(filename)).each do |feat|
    ::Dnd5::Feat.create!(feat)
  end
end

Dir[File.join(Rails.root.join('db/data/dnd2024/features/*.json'))].each do |filename|
  puts "seeding - #{filename}"
  JSON.parse(File.read(filename)).each do |feat|
    ::Dnd2024::Feat.create!(feat)
  end
end

Dir[File.join(Rails.root.join('db/data/daggerheart/feats/*.json'))].each do |filename|
  puts "seeding - #{filename}"
  JSON.parse(File.read(filename)).each do |feat|
    ::Daggerheart::Feat.create!(feat)
  end
end

Dir[File.join(Rails.root.join('db/data/dc20/spells.json'))].each do |filename|
  puts "seeding - #{filename}"
  JSON.parse(File.read(filename)).each do |feat|
    ::Dc20::Feat.create!(feat)
  end
end


markdown = ActiveMarkdown.new
file_content = File.read('db/data/dc20/spells.json')
feats = JSON.parse(file_content)
feats.each do |feat|
  feat['info']['enhancements'].map! do |item|
    item['description'].transform_values! { |value| markdown.call(value: value).strip }
    item
  end
  ::Dc20::Feat.create!(feat)
end

markdown = ActiveMarkdown.new
file_content = File.read('db/data/dc20/maneuvers.json')
feats = JSON.parse(file_content)
feats.each do |feat|
  feat['info']['enhancements'].map! do |item|
    item['description'].transform_values! { |value| markdown.call(value: value).strip }
    item
  end
  ::Dc20::Feat.create!(feat)
end

Dir[File.join(Rails.root.join('db/data/pathfinder2/feats/**/*.json'))].each do |filename|
  puts "seeding - #{filename}"
  JSON.parse(File.read(filename)).each do |feat|
    ::Pathfinder2::Feat.create!(feat)
  end
end

Dir[File.join(Rails.root.join('db/data/fallout/perks/*.json'))].each do |filename|
  puts "seeding - #{filename}"
  JSON.parse(File.read(filename)).each do |feat|
    ::Fallout::Feat.create!(feat)
  end
end

file_content = File.read('db/data/daggerheart/feats.json')
feats = JSON.parse(file_content)
feats.each do |feat|
  item = ::Daggerheart::Feat.find_by(slug: feat['slug'])
  next unless item

  item.update(title: feat['title'].compact_blank, description: feat['description'].compact_blank)
end

file_content = File.read('db/data/pathfinder2/class.json')
data_hash = JSON.parse(file_content)

# Обновление переводов способностей
data_hash = Cosmere::Feat.where(user_id: [nil, "64de04ab-795e-473d-9672-2dadf86e65be"]).hashable_pluck(:id, :slug, :origin, :title, :description)
beautified_json_string = JSON.pretty_generate(data_hash)
File.open('db/data_prod/en/cosmere/feats.json', 'w') do |file|
  file.write(beautified_json_string)
end


file_content = File.read('db/data_prod/ru/cosmere/feats.json')
feats = JSON.parse(file_content)
feats.each do |feat|
  item = ::Cosmere::Feat.find_by(id: feat['id'])
  next unless item

  item.update(feat.except('id', 'slug', 'origin'))
end

# Обновление переводов предметов
data_hash = Cosmere::Item.where(user_id: [nil, "64de04ab-795e-473d-9672-2dadf86e65be"]).hashable_pluck(:id, :slug, :name, :description)
beautified_json_string = JSON.pretty_generate(data_hash)
File.open('db/data_prod/en/cosmere/items.json', 'w') do |file|
  file.write(beautified_json_string)
end


file_content = File.read('db/data_prod/ru/cosmere/items.json')
items = JSON.parse(file_content)
items.each do |item|
  element = ::Cosmere::Item.find_by(id: item['id'])
  next unless element

  element.update(item.except('id', 'slug'))
end

# Обновление переводов v
data_hash = Homebrew.where(user_id: [nil, "64de04ab-795e-473d-9672-2dadf86e65be"]).where(type: ['Cosmere::Homebrews::Ancestry', 'Cosmere::Homebrews::Culture', 'Cosmere::Homebrews::InvestedArt', 'Cosmere::Homebrews::InvestedPath', 'Cosmere::Homebrews::Path', 'Cosmere::Homebrews::Setting', 'Cosmere::Homebrews::Specialization']).hashable_pluck(:id, :type, :title, :description)
beautified_json_string = JSON.pretty_generate(data_hash)
File.open('db/data_prod/en/cosmere/homebrews.json', 'w') do |file|
  file.write(beautified_json_string)
end

file_content = File.read('db/data_prod/ru/cosmere/homebrews.json')
homebrews = JSON.parse(file_content)
homebrews.each do |item|
  element = ::Homebrew.find_by(id: item['id'])
  next unless element

  element.update(item.except('id', 'type'))
end

# file_content = File.read('db/data/daggerheart/domains-output.txt')
# file_content.lines.each do |line|
#   names = line.split('|')
#   en_name = names[1]
#   ru_name = names[2].strip
#   feat = Daggerheart::Feat.where(origin: 7).find_by("title ->> 'en' = ?", en_name)
#   next unless feat

#   feat.update(title: feat.title.merge('ru-DHM' => ru_name)) if ru_name != feat.title['ru']
# end

# file_content = File.read('db/data/fallout/raw_data/weapons.json')
# data_hash = JSON.parse(file_content)

# ranges = { 'C' => 'close', 'M' => 'medium', 'L' => 'long' }

# data_hash = data_hash.map do |item|
#   {
#     slug: item['imageName'].underscore.gsub(' ', '_'),
#     kind: item['Weapon Type'].underscore.gsub(' ', '_'),
#     name: { en: item['imageName'], ru: item['Name'] },
#     data: {
#       weight: item['Weight'] == '<1' ? 1 : item['Weight'].to_i,
#       price: item['Cost'],
#       rarity: item['Rarity']
#     },
#     info: {
#       rating: item['Damage Rating'],
#       effects: item['Damage Effects'].split(', ').map { |item| item.underscore.gsub(' ', '-') },
#       damage: item['Damage Type'].split(' / ').map { |item| item.underscore },
#       rate: item['Rate of Fire'],
#       range: item['Range'].present? ? ranges[item['Range']] : nil,
#       qualities: item['Qualities'].split(', ').map { |item| item.underscore.gsub(' ', '_') },
#     }.compact
#   }
# end

# beautified_json_string = JSON.pretty_generate(data_hash)
# # # Write the beautified JSON string to a file
# File.open('db/data/fallout/weapons.json', 'w') do |file|
#   file.write(beautified_json_string)
# end

# file_content = File.read('db/data/daggerheart/spells-en.json')
# data_hash_en = JSON.parse(file_content)['data']

# data_hash = data_hash_en.map do |item|
#   ru_item = data_hash_ru.find { |i| i['slug'] == item['slug'] }

#   {
#     slug: item['slug'],
#     title: { en: item['name'], ru: ru_item['name'] },
#     description: {
#       en: item['features'][0]['main_body'],
#       ru: ru_item['features'][0]['main_body']
#     },
#     origin: 'domain_card',
#     origin_value: item['domain_slug'],
#     kind: 'static',
#     description_eval_variables: {
#       limit: "1"
#     },
#     eval_variables: {
#       damage_thresholds: "damage_thresholds.merge({ 'severe' => damage_thresholds['severe'] + 8 })"
#     },
#     limit_refresh: "long_rest",
#     conditions: { level: item['level'] },
#     continious: false
#   }
# end

# client = HttpService::Client.new(url: 'https://new.ttg.club')
# response = links.map do |url|
#   sleep(1)
#   client.get(path: "/api/v2/#{url}")[:body]
# end

# beautified_json_string = JSON.pretty_generate(response)
# # # Write the beautified JSON string to a file
# File.open('db/data/dnd2024/spells.json', 'w') do |file|
#   file.write(beautified_json_string)
# end

json = {
  "slug": "psychic_blades",
  "kind": "weapon",
  "name": { "en": "Psychic Blades", "ru": "Психические клинки" },
  "data": {},
  "info": {
    "weapon_skill": "light",
    "type": "thrown",
    "dist": "60/120",
    "damage": "1d6",
    "damage_type": "psychic",
    "caption": ["finesse"],
    "mastery": "vex"
  },
  "itemable_id": "c886bdcc-7120-4f16-8367-259396766cc1",
  "itemable_type": "Feat"
}

Dnd5::Item.create!(json)

Dir[File.join(Rails.root.join('db/data/fallout/weapons.json'))].each do |filename|
  puts "seeding - #{filename}"
  weapons = JSON.parse(File.read(filename))
  Fallout::Item.upsert_all(weapons) if weapons.any?
end

weapons_file = File.read(Rails.root.join('db/data/fallout/weapons/*.json'))
weapons = JSON.parse(weapons_file)
Dc20::Item.upsert_all(weapons) if weapons.any?

weapons_file = File.read(Rails.root.join('db/data/dc20/weapons.json'))
weapons = JSON.parse(weapons_file)
Dc20::Item.upsert_all(weapons) if weapons.any?

focus_file = File.read(Rails.root.join('db/data/dc20/focus.json'))
focus = JSON.parse(focus_file)
Dc20::Item.upsert_all(focus) if focus.any?

armor_file = File.read(Rails.root.join('db/data/dc20/armor.json'))
armor = JSON.parse(armor_file)
Dc20::Item.upsert_all(armor) if armor.any?

shield_file = File.read(Rails.root.join('db/data/dc20/shield.json'))
shield = JSON.parse(shield_file)
Dc20::Item.upsert_all(shield) if shield.any?

weapons_file = File.read(Rails.root.join('db/data/dnd5/weapons.json'))
weapons = JSON.parse(weapons_file)
Dnd5::Item.upsert_all(weapons) if weapons.any?

armor_file = File.read(Rails.root.join('db/data/dnd5/armor.json'))
armor = JSON.parse(armor_file)
Dnd5::Item.upsert_all(armor) if armor.any?

armor_file = File.read(Rails.root.join('db/data/daggerheart/armor.json'))
armor = JSON.parse(armor_file)
Daggerheart::Item.upsert_all(armor) if armor.any?

weapons_file = File.read(Rails.root.join('db/data/daggerheart/weapons.json'))
weapons = JSON.parse(weapons_file)
Daggerheart::Item.upsert_all(weapons) if weapons.any?

spells_file = File.read(Rails.root.join('db/data/daggerheart/domain_cards.json'))
spells = JSON.parse(spells_file)
Daggerheart::Spell.upsert_all(spells) if spells.any?

armor_file = File.read(Rails.root.join('db/data/pathfinder2/armor.json'))
armor = JSON.parse(armor_file)
Pathfinder2::Item.upsert_all(armor) if armor.any?

weapons_file = File.read(Rails.root.join('db/data/pathfinder2/weapons.json'))
weapons = JSON.parse(weapons_file)
Pathfinder2::Item.upsert_all(weapons) if weapons.any?

user = User.create! locale: 'ru', password: SecureRandom.alphanumeric(24)
user.sessions.create!

Item::Recipe.create(
  tool: Dnd5::Item.find_by(slug: 'herbalism'),
  item: Dnd5::Item.find_by(slug: 'potion_healing'),
  info: { output_per_day: 1 }
)

# client = HttpService::Client.new(url: 'https://sb.dccrit.com')
# response = client.post(path: 'rest/v1/rpc/get_spell_list_v3', body: { p_per_page: 50, p_page: 3, p_sort_asc: true, p_sort_by: 'name' }, headers: { 'apiKey' => 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFudnNkcXBieXVqcGZnaGdhcGxhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Mjc1NTI2MjAsImV4cCI6MjA0MzEyODYyMH0.2stuMtZD0DcrX3pbIjKTMV3pJ0rRGrP0aJvS6bydG9U', 'Accept-Encoding' => 'identity' })

# def formatted_price(item)
#   price = item['cost'].except('mana')
#   if item['cost']['mana']
#     price['mp'] = item['cost']['mana'] if item['cost']['mana'].positive?
#     price['mp'] = nil if item['cost']['mana'].negative?
#   end
#   price
# end

# def formatted_range(item)
#   return 0 if item['range'] == 'Self'

#   item['range'].split(' ')[0].to_i
# end

# def formatted_duration(item)
#   return 'instant' if item['duration'] == 'Instantaneous'

#   value = item['duration'].split(' ')[0]
#   return "#{value},m" if item['duration'].include?('Minute')
#   return "#{value},h" if item['duration'].include?('Hour')
# end

# def sustained(item)
#   item['duration'].include?('Sustained')
# end

# def enhancements(item)
#   item['enhancements']&.map do |enh|
#     {
#       name: { "en": enh['name'], "ru": enh['name'] },
#       price: formatted_price(enh),
#       sustained: enh['sustained'],
#       repeatable: enh['repeatable'],
#       description: { "en": enh['desc'], "ru": enh['desc'] }
#     }
#   end
# end

# data_hash = response['list'].filter_map do |data|
#   item = data['data']
#   next unless item['official']

#   {
#     slug: item['name'].underscore.gsub(' ', '_'),
#     kind: 'static',
#     title: { en: item['name'], ru: item['name'] },
#     description: { en: item['desc'], ru: item['desc'] },
#     origin: 'spell',
#     origin_value: item['sources'].join(','),
#     origin_values: item['tags'],
#     price: formatted_price(item),
#     triggers: item['triggers'],
#     reactions: item['reactions'],
#     passive: item['passive'],
#     info: {
#       school: item['schools'][0],
#       range: formatted_range(item),
#       duration: formatted_duration(item),
#       sustained: sustained(item),
#       enhancements: enhancements(item)
#     }.compact
#   }
# end

# beautified_json_string = JSON.pretty_generate(data_hash)
# # # Write the beautified JSON string to a file
# File.open('db/data/dc20/spells_3.json', 'w') do |file|
#   file.write(beautified_json_string)
# end


# client = HttpService::Client.new(url: 'https://sb.dccrit.com')
# response = client.post(path: 'rest/v1/rpc/get_maneuver_list_v3', body: { p_per_page: 50, p_page: 1, p_sort_asc: true, p_sort_by: 'name' }, headers: { 'apiKey' => 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFudnNkcXBieXVqcGZnaGdhcGxhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Mjc1NTI2MjAsImV4cCI6MjA0MzEyODYyMH0.2stuMtZD0DcrX3pbIjKTMV3pJ0rRGrP0aJvS6bydG9U', 'Accept-Encoding' => 'identity' })


# def enhancements(item)
#   item['enhancements']&.map do |enh|
#     {
#       name: { "en": enh['name'], "ru": enh['name'] },
#       price: enh['cost'],
#       repeatable: enh['repeatable'],
#       description: { "en": enh['desc'], "ru": enh['desc'] }
#     }
#   end
# end

# data_hash = response['list'].filter_map do |data|
#   item = data['data']
#   next unless item['official']

#   description = item['desc']
#   description = "#{description}\n\n**Trigger:** #{item['trigger']}" if item['trigger']
#   description = "#{description}\n\n**Reaction:** #{item['reaction']}" if item['reaction']

#   {
#     slug: item['name'].underscore.gsub(' ', '_'),
#     kind: 'static',
#     title: { en: item['name'], ru: item['name'] },
#     description: { en: description, ru: description },
#     origin: 'maneuver',
#     price: item['cost'],
#     origin_value: item['type'].split(' ')[0].underscore,
    
#     info: {
#       range: { en: item['range'], ru: item['range'] },
#       enhancements: enhancements(item)
#     }.compact
#   }
# end

# beautified_json_string = JSON.pretty_generate(data_hash)
# # # Write the beautified JSON string to a file
# File.open('db/data/dc20/maneuvers.json', 'w') do |file|
#   file.write(beautified_json_string)
# end

file_content = File.read('db/data/pathfinder2/charkeeper_equipment.json')
items = JSON.parse(file_content)
# feats = feats.select { |item| item['rus_traits'].include?('Волшебник') }

data_hash = items.filter_map do |item|
  {
    slug: item['name'].underscore.gsub(' ', '_'),
    kind: "item",
    name: { en: item['name'], ru: item['rus_name'] },
    description: { en: item['text'], ru: item['rus_text'] },
    data: { weight: item['rus_bulk'], price: 0 }
  }
end

beautified_json_string = JSON.pretty_generate(data_hash)
# # Write the beautified JSON string to a file
File.open('db/data_prod/pathfinder2/items.json', 'w') do |file|
  file.write(beautified_json_string)
end

file_content = File.read('db/data/dnd2024/spells_v2.json')
spells = JSON.parse(file_content)
spells.each do |spell|
  feat = ::Dnd2024::Feat.where(origin: 6).find_by(slug: spell['slug'])
  next unless feat

  feat.update(title: spell['title'])
end

user = User.first
book = Homebrew::Book.create! name: "Player's Handbook", provider: 'dnd', shared: true, public: true, user: user
slugs = %w[
  aura_of_vitality aura_of_purity armor_of_agathys tasha_bubbling_cauldron swift_quiver witch_bolt yolande_regal_presence
  destructive_wave arcane_vigor arcane_gate compelled_duel hunger_of_hadar hail_of_thorns thunderous_smite friends
  beast_sense toll_the_dead banishing_smite crown_of_madness circle_of_power fount_of_moonlight word_of_radiance
  blade_ward cloud_of_daggers cordon_of_arrows staggering_smite crusader_mantle conjure_barrage summon_aberration summon_fiend
  summon_beast summon_construct summon_celestial summon_undead summon_fey summon_elemental conjure_volley mind_sliver
  arms_of_hadar synaptic_static jallarzi_storm_of_radiance blinding_smite power_word_fortify elemental_weapon lightning_arrow
  telepathy thorn_whip thunderclap steel_wind_strike feign_death grasping_vine wrathful_smite
]
phb_spells = ::Dnd2024::Feat.where(origin: 6, slug: slugs)
phb_spells.each do |spell|
  spell.update user: user
  Homebrew::Book::Item.create homebrew_book: book, itemable: spell
end


book = Homebrew::Book.find_by name: 'Heroes of Faerun', provider: 'dnd'
file_content = File.read('db/data/dnd2024/books/background_feats.json')
JSON.parse(file_content).each do |feat|
  item = ::Dnd2024::Feat.create!(feat.merge(user_id: User.first.id))
  Homebrew::Book::Item.create homebrew_book: book, itemable: item
end

file_content = File.read('db/data/dnd2024/books/backgrounds.json')
ids = JSON.parse(file_content).map do |item|
  feat_slug = item.dig('data', 'selected_feats')[0]
  feat = Dnd2024::Feat.find_by(slug: feat_slug)
  item['data']['selected_feats'] = [feat.id]

  ::Dnd2024::Homebrew::Background.create!(item.merge(user_id: User.first.id)).id
end

HomebrewContext::Dnd::Books::AddBackgroundsCommand.new.call(user: User.first, book: book, ids: ids)

Homebrew.where(type: 'Daggerheart::Homebrews::Speciality').each do |item|
  beautified_json_string = JSON.pretty_generate(item.to_homebrew_json)
  # # Write the beautified JSON string to a file
  File.open("db/data_prod/daggerheart/homebrews/classes/#{item.title['en']}_#{rand(10)}.json", 'w') do |file|
    file.write(beautified_json_string)
  end
end

es_file_content = JSON.parse(File.read('db/data/daggerheart/feats.json'))
file_content = File.read('db/data_prod/daggerheart/feats.json')

content = JSON.parse(file_content).map do |item|
  es = es_file_content.find { item['slug'] == _1['slug'] }
  next item unless es

  item['title'] = item['title'].merge({ 'es' => es['title']['es'] }).compact
  item['description'] = item['description'].merge({ 'es' => es['description']['es'] }).compact
  item
end

feats = Daggerheart::Feat.where(origin: 10, user_id: [nil, "64de04ab-795e-473d-9672-2dadf86e65be"]).map { _1.attributes.slice('slug', 'title', 'description', 'origin_value', 'kind', 'limit_refresh', 'exclude', 'options', 'conditions', 'description_eval_variables', 'eval_variables', 'continious', 'bonus_eval_variables', 'price', 'info', 'reset_on_rest', 'modifiers', 'tokens', 'dices') }
beautified_json_string = JSON.pretty_generate(feats)
# # Write the beautified JSON string to a file
File.open('db/data_prod/daggerheart/mechanics.json', 'w') do |file|
  file.write(beautified_json_string)
end


relation = Dnd2024::Feat.where(origin: 0..5)

relation = relation.where.not(description_eval_variables: {})
  .or(
    relation.where.not(eval_variables: {})
  ).or(
    relation.where.not(bonus_eval_variables: {})
  )

feats = relation.map { _1.attributes.slice('slug', 'title', 'description', 'kind', 'limit_refresh', 'description_eval_variables', 'eval_variables', 'bonus_eval_variables', 'continious', 'info', 'modifiers', 'tokens') }
beautified_json_string = JSON.pretty_generate(feats)
# # Write the beautified JSON string to a file
File.open('db/data_prod/dnd2024/feats.json', 'w') do |file|
  file.write(beautified_json_string)
end

file_content = File.read('db/data_prod/daggerheart/feats.json')
JSON.parse(file_content).each do |item|
  feat = Daggerheart::Feat.find_by(slug: item['slug'])
  next unless feat

  feat.update!(item.slice('description', 'kind', 'limit_refresh', 'description_eval_variables', 'eval_variables', 'continious', 'bonus_eval_variables', 'price', 'modifiers', 'tokens'))
end






user_id = User.first.id
roshar_id = ""
scan_1 = ""
scan_2 = ""

Cosmere::Item.where(kind: ['weapon', 'armor']).find_each do |item|
  item.info['only'] = [roshar_id]
  item.user_id = user_id
  item.save
end

[
  ['agent', 'Investigator', "watchful_gaze", "make_him_talk", nil],
  ['agent', 'Spy', "predictable_outcome", "reasonable_excuse", [roshar_id]],
  ['agent', 'Thief', "risky_behavior", "dirty_hit", nil],
  ['envoy', 'Diplomat', "steadfast_challenge", "envoy_collected", [roshar_id]],
  ['envoy', 'Faithful', "customary_garb", "galvanize", nil],
  ['envoy', 'Mentor', "sound_advice", "practical_demonstration", nil],
  ['hunter', 'Archer', "tagging_shot", "combat_training", [roshar_id]],
  ['hunter', 'Assassin', "startling_blow", "killing_edge", [roshar_id]],
  ['hunter', 'Tracker', "deadly_trap", "animal_bond", nil],
  ['leader', 'Champion', "combat_coordination", "valiant_intervention", [roshar_id]],
  ['leader', 'Officer', "leader_composed", "through_the_fray", nil],
  ['leader', 'Politico', "cutthroat_tactics", "tactical_ploy", nil]
].each do |items|
  feat1 = ::Cosmere::Feat.find_by(slug: items[2])
  feat2 = ::Cosmere::Feat.find_by(slug: items[3])
  specialization = ::Cosmere::Homebrews::Specialization.create(
    title: { en: items[1], ru: items[1] },
    description: { en: '', ru: '' },
    public: true,
    info: {
      only: items[4],
      origin_class: items[0],
      initial_talents: [feat1.id, feat2.id]
    },
    user_id: user_id
  )

  perform_feat(feat1, 'specialization', specialization.id, user_id)
  perform_feat(feat2, 'specialization', specialization.id, user_id)
end

[
  ['Dustbringer', 'Пыленосец', "first_ideal_dustbringer"],
  ['Edgedancer', 'Гранетанцор', "first_ideal_edgedancer"],
  ['Elsecaller', 'Инозватель', "first_ideal_elsecaller"],
  ['Lightweaver', 'Светоплет', "first_ideal_lightweaver"],
  ['Skybreaker', 'Неболом', "first_ideal_skybreaker"],
  ['Stoneward', 'Камнестраж', "first_ideal_stoneward"],
  ['Truthwatcher', 'Правдогляд', "first_ideal_truthwatcher"],
  ['Willshaper', 'Волеформатор', "first_ideal_willshaper"],
  ['Windrunner', 'Ветробегун', "first_ideal_windrunner"]
].each do |items|
  feat1 = ::Cosmere::Feat.find_by(slug: items[2])
  path = ::Cosmere::Homebrews::InvestedPath.create(
    title: { en: items[0], ru: items[1] },
    description: { en: '', ru: '' },
    public: true,
    info: {
      only: [roshar_id],
      initial_talents: [feat1.id]
    },
    user_id: user_id
  )

  perform_feat(feat1, 'radiant_path', path.id, user_id)
end

[
  ['Abrasion', 'Абразия', "abrasion_surge"],
  ['Adhesion', 'Адгезия', "adhesion_surge"],
  ['Cohesion', 'Когезия', "cohesion_surge"],
  ['Division', 'Расщепление', "division_surge"],
  ['Gravitation', 'Гравитация', "gravitation_surge"],
  ['Illumination', 'Иллюминация', "illumination_surge"],
  ['Progression', 'Прогрессия', "progression_surge"],
  ['Tension', 'Напряжение', "tension_surge"],
  ['Transformation', 'Трансформация', "transformation_surge"],
  ['Transportation', 'Транспортация', "transportation_surge"]
].each do |items|
  feat1 = ::Cosmere::Feat.find_by(slug: items[2])
  art = ::Cosmere::Homebrews::InvestedArt.create(
    title: { en: items[0], ru: items[1] },
    description: { en: '', ru: '' },
    public: true,
    info: {
      only: [roshar_id],
      initial_talents: [feat1.id]
    },
    user_id: user_id
  )

  perform_feat(feat1, 'surge', art.id, user_id)
end




def perform_feat(feat, origin, origin_value, user_id)
  required_for = feat.info['required_for']&.filter_map do |slug|
    item = ::Cosmere::Feat.find_by(slug: slug)
    next unless item

    perform_feat(item, origin, origin_value, user_id)

    item.id
  end
  feat.update(
    origin: origin, origin_value: origin_value, info: feat.info.merge('required_for' => required_for), user_id: user_id
  )
end



user = User.first
cultures = HomebrewsV2Context::Import::Cosmere::Cultures::PerformCommand.new
[
  'https://raw.githubusercontent.com/kortirso/charkeeper_data/refs/heads/master/cosmere/stormlight/cultures.json',
  'https://raw.githubusercontent.com/kortirso/charkeeper_data/refs/heads/master/cosmere/mistborn/cultures.json'
].each do |url|
  response = Net::HTTP.get(URI(url))
  JSON.parse(response).each { |item| cultures.call(item.merge(user: user)) }
end

# cultures = HomebrewsV2Context::Import::Cosmere::Cultures::PerformCommand.new
# [
#   '../charkeeper_data/cosmere/stormlight/cultures.json',
#   '../charkeeper_data/cosmere/mistborn/cultures.json'
# ].each do |url|
#   response = File.read(url)
#   JSON.parse(response).each { |item| cultures.call(item.merge(user: user)) }
# end

ancestries = HomebrewsV2Context::Import::Cosmere::Ancestries::PerformCommand.new
[
  'https://raw.githubusercontent.com/kortirso/charkeeper_data/refs/heads/master/cosmere/mistborn/ancestries.json'
].each do |url|
  response = Net::HTTP.get(URI(url))
  JSON.parse(response).each { |item| ancestries.call(item.merge(user: user)) }
end

Cosmere::Homebrews::Ancestry.find_each do |brew|
  ids = brew.info.initial_talents.map do |title|
    Cosmere::Feat.find_by("title ->> 'en' = ?", title)&.id || title
  end
  brew.info.initial_talents = ids
  brew.info.key_talent = (Cosmere::Feat.find_by("title ->> 'en' = ?", brew.info.key_talent)&.id || brew.info.key_talent)
  brew.save
end

feat1 = ::Cosmere::Feat.find_by(slug: "change_form")
ancestry = ::Cosmere::Homebrews::Ancestry.create(
  title: { en: "Singer", ru: 'Певец' },
  description: { en: '', ru: '' },
  public: true,
  info: {
    only: [roshar_id],
    initial_talents: [feat1.id],
    key_talent: feat1.id
  },
  user_id: user_id
)
perform_feat(feat1, 'ancestry', ancestry.id, user_id)



specializations = HomebrewsV2Context::Import::Cosmere::Specializations::PerformCommand.new
[
  'https://raw.githubusercontent.com/kortirso/charkeeper_data/refs/heads/master/cosmere/stormlight/specializations.json',
  'https://raw.githubusercontent.com/kortirso/charkeeper_data/refs/heads/master/cosmere/mistborn/specializations.json'
].each do |url|
  response = Net::HTTP.get(URI(url))
  JSON.parse(response).each { |item| specializations.call(item.merge(user: user)) }
end

Cosmere::Homebrews::Specialization.find_each do |brew|
  ids = brew.info.initial_talents.map do |title|
    Cosmere::Feat.where("title ->> 'en' = ?", title).last&.id || title
  end
  brew.info.initial_talents = ids
  brew.save
end

# specializations = HomebrewsV2Context::Import::Cosmere::Specializations::PerformCommand.new
# [
#   '../charkeeper_data/cosmere/stormlight/specializations.json',
#   '../charkeeper_data/cosmere/mistborn/specializations.json'
# ].each do |url|
#   response = File.read(url)
#   JSON.parse(response).each { |item| specializations.call(item.merge(user: user)) }
# end

invested_paths = HomebrewsV2Context::Import::Cosmere::InvestedPaths::PerformCommand.new
[
  'https://raw.githubusercontent.com/kortirso/charkeeper_data/refs/heads/master/cosmere/mistborn/invested_paths.json'
].each do |url|
  response = Net::HTTP.get(URI(url))
  JSON.parse(response).each { |item| invested_paths.call(item.merge(user: user)) }
end

Cosmere::Homebrews::InvestedPath.find_each do |brew|
  ids = brew.info.initial_talents.map do |title|
    Cosmere::Feat.where("title ->> 'en' = ?", title).last&.id || title
  end
  brew.info.initial_talents = ids
  brew.save
end




invested_arts = HomebrewsV2Context::Import::Cosmere::InvestedArts::PerformCommand.new
[
  'https://raw.githubusercontent.com/kortirso/charkeeper_data/refs/heads/master/cosmere/mistborn/invested_arts.json'
].each do |url|
  response = Net::HTTP.get(URI(url))
  JSON.parse(response).each { |item| invested_arts.call(item.merge(user: user)) }
end

Cosmere::Homebrews::InvestedArt.find_each do |brew|
  ids = brew.info.initial_talents.map do |title|
    Cosmere::Feat.where("title ->> 'en' = ?", title).last&.id || title
  end
  brew.info.initial_talents = ids
  brew.save
end



items = HomebrewsV2Context::Import::Cosmere::Items::Weapons::AddCommand.new
[
  'https://raw.githubusercontent.com/kortirso/charkeeper_data/refs/heads/master/cosmere/mistborn/weapons.json'
].each do |url|
  response = Net::HTTP.get(URI(url))
  JSON.parse(response).each { |item| items.call(item.merge(user: user)) }
end

items = HomebrewsV2Context::Import::Cosmere::Items::Armors::AddCommand.new
[
  'https://raw.githubusercontent.com/kortirso/charkeeper_data/refs/heads/master/cosmere/mistborn/armor.json'
].each do |url|
  response = Net::HTTP.get(URI(url))
  JSON.parse(response).each { |item| items.call(item.merge(user: user)) }
end




def uuid?(string)
  uuid_regex = /\A[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\z/
  string.match?(uuid_regex)
end

Cosmere::Feat.find_each do |brew|
  required_for = brew.info['required_for']&.map do |title|
    next title if uuid?(title)

    Cosmere::Feat.where("title ->> 'en' = ?", title).last&.id || Cosmere::Feat.find_by(slug: title)&.id || title
  end
  brew.info['required_for'] = required_for
  brew.save
end


singer_id = ''
Cosmere::Character.find_each do |character|
  character.data['setting'] = roshar_id
  character.data['ancestry'] = singer_id if character.data['ancestry'] == 'singer'

  cultures = Charkeeper::Container.resolve('cache.cosmere_names').fetch_list[:cultures]
  character.data['cultures'] = character.data['cultures'].map do |item|
    cultures.find { |key, values| values[:name]['en'].downcase == item }[0]
  end
  character.save
end

Homebrew::Book.last(2).each { |i| i.update(shared: true) }
ids = ["", ""]

User.pluck(:id).each do |user|
  ids.each do |id|
    User::Book.create(user_id: user, homebrew_book_id: id)
  end
end
