# frozen_string_literal: true

require 'json'

LOCALES = %w[en ru es].freeze

path = Rails.root.join('db/data/cthulhu7/catalog.json')
payload = JSON.parse(path.read)
dry_run = ARGV.include?('--dry-run')

eras = payload.fetch('eras').pluck('slug')
items = payload.fetch('items')

items.each do |item|
  missing_locales = LOCALES - item.fetch('name').keys
  raise "#{item.fetch('slug')}: missing locales #{missing_locales.join(', ')}" if missing_locales.any?

  unknown_eras = item.dig('info', 'eras').to_a - eras
  raise "#{item.fetch('slug')}: unknown eras #{unknown_eras.join(', ')}" if unknown_eras.any?

  if item.fetch('kind') == 'weapon'
    required = %w[skill damage with_damage_bonus distance attacks]
    missing = required - item.fetch('info').keys
    raise "#{item.fetch('slug')}: missing weapon fields #{missing.join(', ')}" if missing.any?
  end

  record = Cthulhu7::Item.find_or_initialize_by(slug: item.fetch('slug'), user_id: nil)
  record.assign_attributes(item.slice('kind', 'name', 'info').merge('external_source' => nil, 'external_id' => nil))

  action = if record.new_record?
    'create'
  elsif record.changed?
    'update'
  else
    'keep'
  end
  puts "#{action.ljust(6)} #{item.fetch('slug')}"
  record.save! unless dry_run || action == 'keep'
end

puts "#{dry_run ? 'Previewed' : 'Synchronized'} #{items.size} Cthulhu 7 catalogue items"
