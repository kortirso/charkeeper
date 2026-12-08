# frozen_string_literal: true

class CreateLootTables < ActiveRecord::Migration[8.0]
  disable_ddl_transaction!

  class MigrationLootTable < ActiveRecord::Base
    self.table_name = 'loot_tables'
  end

  def up
    create_loot_tables
    create_loot_table_items
    add_external_identity_to_items
    create_local_loot_tables
  end

  def down
    remove_index :items, column: %i[external_source external_id], algorithm: :concurrently
    remove_columns :items, :external_source, :external_id
    drop_table :loot_table_items
    drop_table :loot_tables
  end

  private

  def create_loot_tables
    create_table :loot_tables, id: :uuid do |t|
      t.string :provider, null: false
      t.string :source, null: false
      t.string :external_id, null: false
      t.jsonb :title, null: false, default: {}
      t.string :mode, null: false
      t.jsonb :configuration, null: false, default: {}
      t.string :data_version
      t.boolean :active, null: false, default: true
      t.datetime :last_seen_at
      t.timestamps
    end

    add_index :loot_tables, %i[provider source external_id], unique: true
    add_index :loot_tables, %i[provider active]
  end

  def create_loot_table_items
    create_table :loot_table_items, id: :uuid do |t|
      t.uuid :loot_table_id, null: false
      t.uuid :item_id, null: false
      t.timestamps
    end

    add_index :loot_table_items, %i[loot_table_id item_id], unique: true
  end

  def add_external_identity_to_items
    add_column :items, :external_source, :string
    add_column :items, :external_id, :string
    add_index :items,
              %i[external_source external_id],
              unique: true,
              where: 'external_source IS NOT NULL AND external_id IS NOT NULL',
              algorithm: :concurrently
  end

  def create_local_loot_tables
    now = Time.current
    rows = [
      {
        provider: 'daggerheart', source: 'charkeeper', external_id: 'items', mode: 'std',
        title: { en: 'Core items', ru: 'Базовые предметы', es: 'Objetos básicos' },
        configuration: { kind: 'item', options: { dice: { min: 1, max: 6 } } },
        active: true, last_seen_at: now, created_at: now, updated_at: now
      },
      {
        provider: 'daggerheart', source: 'charkeeper', external_id: 'consumables', mode: 'std',
        title: { en: 'Core consumables', ru: 'Базовые расходники', es: 'Consumibles básicos' },
        configuration: { kind: 'consumables', options: { dice: { min: 1, max: 6 } } },
        active: true, last_seen_at: now, created_at: now, updated_at: now
      }
    ]

    MigrationLootTable.insert_all!(rows)
  end
end
