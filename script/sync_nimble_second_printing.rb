# frozen_string_literal: true

# bin/rails runner script/sync_nimble_second_printing.rb
# NIMBLE_APPLY=1 bin/rails runner script/sync_nimble_second_printing.rb
require 'json'

class SyncNimbleSecondPrinting
  SPELL_CACHE_VERSIONS = %w[legacy 0.5.19].freeze

  def initialize(apply:)
    @apply = apply
    @notes = Hash.new(0)
    @catalog = JSON.parse(Rails.root.join('db/data/nimble/second_printing.json').read)
  end

  def call
    if @apply
      ApplicationRecord.with_advisory_lock!('sync_nimble_second_printing') do
        ActiveRecord::Base.transaction { sync_catalog }
      end
      clear_spell_cache
    else
      sync_catalog
    end

    puts "#{@apply ? 'Applied' : 'Previewed'} #{@notes.values.sum} changes (#{@notes.to_h})"
  end

  private

  def sync_catalog
    @catalog.fetch('items').each { |slug, entry| sync_record(Nimble::Item, slug, entry) }
    @catalog.fetch('feats').each do |slug, entry|
      feat = sync_record(Nimble::Feat, slug, entry)
      sync_level_feature(feat) if entry.dig('conditions', 'level') && !feat.info['retired']
    end
  end

  def sync_record(model, slug, entry)
    record = find_record(model, slug, entry['new'])

    entry.except('new', 'replace').each do |key, value|
      value = merge_attribute(record.public_send(key), value) if entry.fetch('replace', []).exclude?(key)
      record.public_send("#{key}=", value)
    end
    return record unless record.new_record? || record.changed?

    track(record.new_record? ? :create : :update, model.name, slug)
    record.save! if @apply
    record
  end

  def find_record(model, slug, allow_create)
    scope = model.where(user_id: nil, slug: slug)
    scope = scope.lock if @apply
    return scope.new if allow_create && !scope.exists?

    scope.sole
  end

  def merge_attribute(current, value)
    current = current.attributes if current.respond_to?(:attributes)
    return current.deep_merge(value) if current.is_a?(Hash) && value.is_a?(Hash)

    value
  end

  def sync_level_feature(feat)
    data_key = { 'class' => 'main_class', 'subclass' => 'subclass' }.fetch(feat.origin)
    attached = Character::Feat.where(feat_id: feat.id).select(:character_id)
    eligible = Nimble::Character.where('data ->> ? = ?', data_key, feat.origin_value)
      .where("(data ->> 'level')::integer >= ?", feat.conditions.fetch('level'))
      .where.not(id: attached)

    eligible.find_each do |character|
      track(:attach, feat.slug)
      attach_level_feature(character, feat) if @apply
    end
  end

  def attach_level_feature(character, feat)
    add_feat = Charkeeper::Container.resolve('commands.characters_context.nimble.feats.add')
    character.with_lock do
      result = add_feat.call(character: character, feat: feat)
      raise "Could not attach #{feat.slug}" if result[:errors].present?
    end
  end

  def clear_spell_cache
    I18n.available_locales.each do |locale|
      SPELL_CACHE_VERSIONS.each { |version| Rails.cache.delete("nimble_spells/#{locale}/0.5.19/#{version}") }
      Rails.cache.delete("nimble_spells/#{locale}/0.5.4")
    end
  end

  def track(action, *details)
    @notes[action] += 1
    puts [action, *details].join(' ')
  end
end

SyncNimbleSecondPrinting.new(apply: ENV['NIMBLE_APPLY'] == '1').call
