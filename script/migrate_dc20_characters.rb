# frozen_string_literal: true

# Load in Rails console after SyncDc20Catalog. Pass explicit character IDs.
# Preview: MigrateDc20Characters.new.call(ids: ids)
# Apply:   MigrateDc20Characters.new.call(ids: ids, apply: true, snapshot: path)
# Undo:    MigrateDc20Characters.new.restore(snapshot: path)
class MigrateDc20Characters
  VERSION = 'dc20-0.11'
  RESOURCES = %w[health mana_points stamina_points rest_points grit_points].freeze

  def call(ids:, apply: false, snapshot: nil)
    raise ArgumentError, 'Specify a new snapshot file' if apply && snapshot.blank?

    Character.transaction do
      plans = ids.uniq.sort.map { |id| plan(id, apply) }
      changed = plans.select { |row| row[:changes].any? }
      persist(changed, snapshot) if apply && changed.any?
      plans.map { |row| row.except(:before) }
    end
  end

  def restore(snapshot:)
    backup = JSON.parse(File.read(snapshot))
    raise ArgumentError, 'Unknown snapshot format' unless backup.fetch('version') == VERSION

    Character.transaction do
      backup.fetch('characters').each do |row|
        id = row.fetch('id')
        original = row.fetch('before')
        expected = original.merge(row.fetch('changes'))
        raise ActiveRecord::StaleObjectError unless read(id, true) == expected

        write(id, original)
      end
    end
  end

  private

  # Use the base model for lossless JSONB, including fields unknown to StoreModel.
  def scope(id)
    Character.dc20.parents.where(id: id)
  end

  def read(id, lock)
    scope(id).lock(lock).pick(:data) || raise(ActiveRecord::RecordNotFound)
  end

  def write(id, data)
    scope(id).update_all(data: data, updated_at: Time.current)
  end

  def plan(id, lock)
    before = read(id, lock)
    character = Dc20::Character.find(id)
    character.data.wild_form = nil
    changes = training_changes(before).merge(resource_changes(before, character.decorator))
    { id: id, before: before, changes: changes, review: review(character) }
  end

  def training_changes(before)
    training = before.fetch('combat_expertise', [])
    return {} unless training.intersect?(%w[light_shield heavy_shield])

    { 'combat_expertise' => training.map { |key| %w[light_shield heavy_shield].include?(key) ? 'shield' : key }.uniq }
  end

  def resource_changes(before, sheet)
    RESOURCES.each_with_object({}) do |key, result|
      current = before.dig(key, 'current')
      next unless current.is_a?(Integer)

      limit = sheet.public_send(key).fetch('max')
      next if current <= limit || limit.negative?

      result[key] = before[key].merge('current' => limit)
    end
  end

  def review(character)
    data = character.data
    flags = ancestry_flags(data)
    flags << :talents if data.selected_talents.values.sum > data.talent_choices.size
    flags << :resistances if data.resistances.any? { |effect| effect.size > 2 }
    flags << :initiative if character.bonuses.pluck(:value).flatten.any? { |bonus| bonus.key?('initiative') }
    flags
  end

  def ancestry_flags(data)
    flags = []
    flags << :beastborn if Array(data.ancestries).include?('beastborn')
    flags << :subclass if Dc20::Character.class_info(data.main_class)&.dig('legacy_subclasses', data.subclass)
    flags << :ancestry_budget if review_ancestry?(data)
    flags
  end

  def review_ancestry?(data)
    return true if data.ancestry_points.negative?

    counts = data.ancestry_features
    prices = counts.empty? ? {} : trait_prices(counts.keys)
    cost = counts.sum { |key, count| prices.dig(key, 'price').to_i * count }
    prices.size != counts.size || cost + data.ancestry_points > (data.level >= 5 ? 7 : 5)
  end

  def trait_prices(slugs)
    Dc20::Feat.where(origin: 'ancestry', slug: slugs, user_id: nil).pluck(:slug, :info).to_h
  end

  def persist(changed, snapshot)
    File.open(snapshot, File::WRONLY | File::CREAT | File::EXCL, 0o600) do |file|
      file.write(JSON.generate(version: VERSION, characters: changed))
      file.fsync
    end
    changed.each { |row| write(row[:id], row[:before].merge(row[:changes])) }
  end
end
