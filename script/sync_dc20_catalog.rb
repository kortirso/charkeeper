# frozen_string_literal: true

require 'net/http'

# Reuse the same instance to apply the files reviewed in the preview.
# sync = SyncDc20Catalog.new
# sync.call
# sync.call(apply: true)
class SyncDc20Catalog
  def initialize(locale: I18n.default_locale)
    @locale = locale
  end

  def call(apply: false)
    @catalog ||= download_catalog
    ApplicationRecord.with_advisory_lock!('dc20_sync_catalog', timeout_seconds: 0) do
      ApplicationRecord.transaction { sync(apply) }
    end
  end

  private

  def download_catalog
    path = "/kortirso/charkeeper_data/refs/heads/master/prod/#{@locale}/dc20"
    Net::HTTP.start('raw.githubusercontent.com', 443, use_ssl: true, open_timeout: 5, read_timeout: 30) do |http|
      %w[feats items].index_with { |name| download(http, "#{path}/#{name}.json") }
    end
  end

  def download(http, path)
    response = http.get(path)
    response.value
    rows = JSON.parse(response.body)
    raise ArgumentError, "Invalid DC20 catalog at #{path}" unless rows.is_a?(Array) && rows.any? && rows.all?(Hash)

    rows
  end

  def records
    feats = @catalog.fetch('feats').filter_map { |row| feat(row) if row.key?('info') }
    items = @catalog.fetch('items').filter_map { |row| item(row) }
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
    points = Dc20Context::AncestrySelection::TRADE_TRAITS + %w[attribute_increase skill_increase]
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
