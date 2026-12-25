# frozen_string_literal: true

module Dc20Catalog
  def self.load_feats
    rows('feats').each do |row|
      next unless row.key?('info')

      row['kind'] ||= 'static'
      Dc20::Feat.create!(row)
    end
  end

  def self.load_existing
    rows('feats').each do |row|
      next unless row.key?('id') && row.key?('info')

      Dc20::Feat.create!(row.slice('id', 'slug', 'origin', 'origin_value').merge('kind' => 'static'))
    end
    rows('items').each do |row|
      Dc20::Item.create!(row.slice('id', 'slug', 'kind')) if row.key?('id') && row['kind'] == 'shield'
    end
  end

  def self.rows(name)
    JSON.parse(Rails.root.join("db/data_prod/#{I18n.default_locale}/dc20/#{name}.json").read)
  end
end
