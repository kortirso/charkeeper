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
    items = rows('items').filter_map { |row| item(row) }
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

  def item(row)
    scope = ::Dc20::Item.kept.where(kind: row.fetch('kind'), user_id: nil, itemable: nil, external_source: nil)
    record = lookup(scope, row)
    return unless record

    if row.dig('info', 'retired')
      record.info = record.info.merge('retired' => true)
    else
      record.assign_attributes(row.slice('name', 'info', 'modifiers', 'charges', 'data'))
      record.description = row.fetch('description') if row.fetch('description').values.any?(&:present?)
    end
    record
  end

  def feat(row)
    record = lookup(::Dc20::Feat.where(origin: row.fetch('origin'), user_id: nil), row)
    return unless record

    attributes = row.slice(
      'title', 'description', 'origin_value', 'origin_values', 'kind', 'price', 'modifiers', 'limit_refresh', 'conditions',
      'continious', 'options', 'exclude', 'description_eval_variables'
    )
    record.assign_attributes(attributes)
    update_info(record, row)
    record
  end

  def update_info(record, row)
    if record.origin == 'talent' && !row.dig('info', 'retired')
      record.info = record.info.except('increase', 'rewrite', 'required_features', 'max', 'limit', 'feats')
    end
    record.info = record.info.merge(row.fetch('info'))
    points = Dc20::AncestrySelection::TRADE_TRAITS + %w[attribute_increase skill_increase]
    record.info = record.info.except('increase') if record.origin == 'ancestry' && points.include?(record.slug)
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
