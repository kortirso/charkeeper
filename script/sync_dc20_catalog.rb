# frozen_string_literal: true

# Rails console
# load Rails.root.join('script/sync_dc20_catalog.rb')
# SyncDc20Catalog.new.call
# SyncDc20Catalog.new.call(apply: true)
class SyncDc20Catalog
  def call(apply: false)
    ApplicationRecord.with_advisory_lock!('dc20_sync_catalog', timeout_seconds: 0) do
      ApplicationRecord.transaction { sync(apply) }
    end
  end

  private

  def records
    feats = rows('feats').filter_map { |row| feat(row) if row.key?('info') }
    items = rows('items').filter_map { |row| shield(row) if row['kind'] == 'shield' }
    feats + items
  end

  def sync(apply)
    records.filter_map do |record|
      next unless record.changed?

      change = { slug: record.slug, action: record.new_record? ? :create : :update }
      record.save! if apply
      change
    end
  end

  def rows(filename)
    JSON.parse(Rails.root.join("db/data_prod/#{I18n.default_locale}/dc20/#{filename}.json").read)
  end

  def shield(row)
    scope = ::Dc20::Item.kept.where(kind: 'shield', user_id: nil, itemable: nil, external_source: nil)
    item = lookup(scope, row)
    return unless item

    item.assign_attributes(row.slice('info', 'modifiers'))
    item.name = row.fetch('name') if item.new_record?
    item
  end

  def feat(row)
    record = lookup(::Dc20::Feat.where(origin: row.fetch('origin'), user_id: nil), row)
    return unless record

    attributes = row.slice(
      'title', 'description', 'origin_value', 'kind', 'modifiers', 'limit_refresh', 'conditions',
      'continious', 'options', 'exclude', 'description_eval_variables'
    )
    record.assign_attributes(attributes)
    record.info = record.info.merge(row.fetch('info'))
    record.info = record.info.except('increase') if %w[attribute_increase skill_increase].include?(record.slug)
    record
  end

  def lookup(scope, row)
    scope = scope.where(slug: row.fetch('slug'))
    return scope.find_by(id: row.fetch('id')) if row.key?('id')

    scope.sole
  rescue ActiveRecord::RecordNotFound
    scope.new
  end
end

if $PROGRAM_NAME == __FILE__
  apply = ENV['DC20_APPLY'] == '1'
  changes = SyncDc20Catalog.new.call(apply: apply)
  changes.each { |change| puts "#{change[:action]} #{change[:slug]}" }
  puts "#{apply ? 'Applied' : 'Planned'} changes: #{changes.size}"
end
