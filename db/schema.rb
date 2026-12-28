# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[8.1].define(version: 2026_12_28_140116) do
  # These are extensions that must be enabled in order to support this database
  enable_extension "pg_catalog.plpgsql"
  enable_extension "pgcrypto"
  enable_extension "uuid-ossp"

  create_table "active_admin_comments", force: :cascade do |t|
    t.string "namespace"
    t.text "body"
    t.string "resource_type"
    t.bigint "resource_id"
    t.string "author_type"
    t.bigint "author_id"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["author_type", "author_id"], name: "index_active_admin_comments_on_author"
    t.index ["namespace"], name: "index_active_admin_comments_on_namespace"
    t.index ["resource_type", "resource_id"], name: "index_active_admin_comments_on_resource"
  end

  create_table "active_bot_objects", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.string "source", null: false
    t.string "object", null: false
    t.uuid "user_id", null: false
    t.jsonb "info", default: {}, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["user_id", "source", "object"], name: "index_active_bot_objects_on_user_id_and_source_and_object", unique: true
  end

  create_table "active_storage_attachments", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.string "name", null: false
    t.string "record_type", null: false
    t.uuid "record_id", null: false
    t.uuid "blob_id", null: false
    t.datetime "created_at", null: false
    t.index ["blob_id"], name: "index_active_storage_attachments_on_blob_id"
    t.index ["record_type", "record_id", "name", "blob_id"], name: "index_active_storage_attachments_uniqueness", unique: true
  end

  create_table "active_storage_blobs", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.string "key", null: false
    t.string "filename", null: false
    t.string "content_type"
    t.text "metadata"
    t.string "service_name", null: false
    t.bigint "byte_size", null: false
    t.string "checksum"
    t.datetime "created_at", null: false
    t.index ["key"], name: "index_active_storage_blobs_on_key", unique: true
  end

  create_table "active_storage_variant_records", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "blob_id", null: false
    t.string "variation_digest", null: false
    t.index ["blob_id", "variation_digest"], name: "index_active_storage_variant_records_uniqueness", unique: true
  end

  create_table "campaign_channels", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "campaign_id", null: false
    t.uuid "channel_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["campaign_id"], name: "index_campaign_channels_on_campaign_id"
    t.index ["channel_id"], name: "index_campaign_channels_on_channel_id", unique: true
  end

  create_table "campaign_characters", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "campaign_id", null: false
    t.uuid "character_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["campaign_id", "character_id"], name: "index_campaign_characters_on_campaign_id_and_character_id", unique: true
  end

  create_table "campaign_items", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "campaign_id", null: false
    t.uuid "item_id", null: false
    t.string "name"
    t.text "notes"
    t.jsonb "states", default: {}, null: false
    t.jsonb "modifiers", default: {}, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["campaign_id", "item_id"], name: "index_campaign_items_on_campaign_id_and_item_id"
  end

  create_table "campaign_notes", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "campaign_id", null: false
    t.string "title", null: false
    t.text "value", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["campaign_id"], name: "index_campaign_notes_on_campaign_id"
  end

  create_table "campaigns", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "user_id", null: false
    t.string "name", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "provider", null: false
    t.boolean "pregens", default: false, comment: "Возможность передавать персонажей"
    t.index ["user_id"], name: "index_campaigns_on_user_id"
  end

  create_table "channels", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.integer "provider", limit: 2, null: false
    t.string "external_id"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.uuid "campaign_id"
    t.index ["campaign_id"], name: "index_channels_on_campaign_id"
  end

  create_table "character_bonus", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.jsonb "value", default: {}, null: false
    t.string "comment"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.uuid "bonusable_id", null: false
    t.string "bonusable_type", null: false
    t.jsonb "dynamic_value", default: {}, null: false
    t.boolean "enabled", default: true, null: false
    t.index ["bonusable_id", "bonusable_type"], name: "index_character_bonus_on_bonusable_id_and_bonusable_type"
  end

  create_table "character_companions", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.string "type", null: false
    t.string "name", null: false
    t.uuid "character_id", null: false
    t.jsonb "data", default: {}, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.text "caption"
    t.index ["type"], name: "index_character_companions_on_type"
  end

  create_table "character_feats", id: :uuid, default: -> { "gen_random_uuid()" }, comment: "Навыки персонажа", force: :cascade do |t|
    t.uuid "character_id", null: false
    t.uuid "feat_id", null: false
    t.jsonb "value", comment: "Выбранные опции навыка, либо введенный текст"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.integer "limit_refresh", limit: 2, comment: "Событие для обновления лимита"
    t.integer "used_count", comment: "Кол-во использований"
    t.boolean "active", default: false, comment: "Включен ли эффект навыка"
    t.boolean "ready_to_use"
    t.text "notes"
    t.integer "selected_count"
    t.string "kind", default: "default", null: false
    t.string "prepared_by"
    t.integer "tokens", comment: "Текущее кол-во токенов"
    t.jsonb "dices", comment: "Текущие значения дайсов"
    t.index ["character_id", "feat_id", "kind", "prepared_by"], name: "idx_on_character_id_feat_id_kind_prepared_by_4db15cdd26", unique: true
  end

  create_table "character_formulas", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "character_id", null: false
    t.uuid "item_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["character_id", "item_id"], name: "index_character_formulas_on_character_id_and_item_id", unique: true
  end

  create_table "character_items", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "character_id", null: false
    t.uuid "item_id", null: false
    t.jsonb "data", default: {}, null: false, comment: "Свойства предметов в экипировке"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.text "notes"
    t.integer "state", limit: 2, default: 2, null: false
    t.jsonb "states", default: {}, null: false
    t.string "name", comment: "Измененное название предмета"
    t.jsonb "modifiers", default: {}, null: false
    t.integer "charges"
    t.index ["character_id", "item_id"], name: "index_character_items_on_character_id_and_item_id"
  end

  create_table "character_notes", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "character_id", null: false
    t.text "value", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "title", null: false
    t.index ["character_id"], name: "index_character_notes_on_character_id"
  end

  create_table "character_resources", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "character_id", null: false
    t.uuid "custom_resource_id", null: false
    t.integer "value", default: 0, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["character_id"], name: "index_character_resources_on_character_id"
    t.index ["custom_resource_id"], name: "index_character_resources_on_custom_resource_id"
  end

  create_table "character_spells", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "character_id", null: false
    t.uuid "spell_id", null: false
    t.jsonb "data", default: {}, null: false, comment: "Свойства подготовленных заклинания"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.text "notes"
    t.index ["character_id", "spell_id"], name: "index_character_spells_on_character_id_and_spell_id"
  end

  create_table "characters", id: :uuid, default: -> { "gen_random_uuid()" }, comment: "Персонажи", force: :cascade do |t|
    t.string "type", null: false, comment: "Система, для которой создан персонаж"
    t.uuid "user_id", null: false
    t.string "name", null: false
    t.jsonb "data", default: {}, null: false, comment: "Свойства персонажа"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.datetime "equipment_updated_at"
    t.uuid "parent_id"
    t.integer "position", comment: "Позиция персонажа в сортированном списке юзера"
    t.index ["parent_id"], name: "index_characters_on_parent_id", where: "(parent_id IS NOT NULL)"
    t.index ["type"], name: "index_characters_on_type"
    t.index ["user_id"], name: "index_characters_on_user_id"
  end

  create_table "custom_resources", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "resourceable_id", null: false
    t.string "resourceable_type", null: false
    t.string "name", null: false
    t.text "description"
    t.integer "max_value", default: 1, null: false
    t.jsonb "resets", default: {}, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.integer "reset_direction", default: 0, null: false, comment: "0 - сброс к нулю, 1 - сброс к максимуму"
    t.index ["resourceable_id", "resourceable_type"], name: "idx_on_resourceable_id_resourceable_type_718cca992a"
  end

  create_table "daggerheart_projects", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "character_id", null: false
    t.uuid "goal_id"
    t.string "goal_type"
    t.integer "complexity", default: 1, null: false
    t.string "title", null: false
    t.string "description"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.integer "progress", default: 0, null: false
    t.index ["character_id"], name: "index_daggerheart_projects_on_character_id"
    t.index ["goal_id", "goal_type"], name: "index_daggerheart_projects_on_goal_id_and_goal_type", where: "((goal_id IS NOT NULL) AND (goal_type IS NOT NULL))"
  end

  create_table "feats", id: :uuid, default: -> { "gen_random_uuid()" }, comment: "Навыки", force: :cascade do |t|
    t.string "type", null: false
    t.string "slug"
    t.jsonb "title", default: {}, null: false
    t.jsonb "description", default: {}, null: false
    t.integer "origin", limit: 2, null: false, comment: "Тип применимости навыка"
    t.string "origin_value", comment: "Значение применимости навыка"
    t.integer "kind", limit: 2, null: false
    t.integer "limit_refresh", limit: 2, comment: "Событие для обновления лимита"
    t.string "exclude", comment: "Заменяемые навыки", array: true
    t.jsonb "options", comment: "Опции для выбора"
    t.jsonb "conditions", default: {}, null: false, comment: "Условия доступности навыка"
    t.jsonb "description_eval_variables", default: {}, null: false, comment: "Вычисляемые переменные для описания"
    t.jsonb "eval_variables", default: {}, null: false, comment: "Вычисляемые переменные"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.uuid "user_id"
    t.string "origin_values", comment: "Несколько источников, которые могут иметь навык", array: true
    t.boolean "continious", default: false, comment: "Имеет ли навык включаемый эффект"
    t.jsonb "bonus_eval_variables"
    t.jsonb "price", default: {}, comment: "Цена активации способности"
    t.jsonb "info", default: {}, null: false
    t.integer "reset_on_rest", limit: 2, comment: "Сбрасывать выбор на отдыхе"
    t.jsonb "modifiers", default: {}, null: false
    t.boolean "public", default: false
    t.jsonb "tokens", comment: "Настройки токенов для навыков"
    t.integer "upvotes_count", default: 0, null: false
    t.jsonb "dices", comment: "Настройки дайсов"
    t.index ["origin"], name: "index_feats_on_origin"
    t.index ["origin_value"], name: "index_feats_on_origin_value", where: "(origin_value IS NOT NULL)"
    t.index ["origin_values"], name: "index_feats_on_origin_values", where: "(origin_values IS NOT NULL)", using: :gin
    t.index ["slug"], name: "index_feats_on_slug", where: "(slug IS NOT NULL)"
    t.index ["type"], name: "index_feats_on_type"
    t.index ["user_id"], name: "index_feats_on_user_id"
  end

  create_table "good_job_batches", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.text "description"
    t.jsonb "serialized_properties"
    t.text "on_finish"
    t.text "on_success"
    t.text "on_discard"
    t.text "callback_queue_name"
    t.integer "callback_priority"
    t.datetime "enqueued_at"
    t.datetime "discarded_at"
    t.datetime "finished_at"
    t.datetime "jobs_finished_at"
  end

  create_table "good_job_executions", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.uuid "active_job_id", null: false
    t.text "job_class"
    t.text "queue_name"
    t.jsonb "serialized_params"
    t.datetime "scheduled_at"
    t.datetime "finished_at"
    t.text "error"
    t.integer "error_event", limit: 2
    t.text "error_backtrace", array: true
    t.uuid "process_id"
    t.interval "duration"
    t.index ["active_job_id", "created_at"], name: "index_good_job_executions_on_active_job_id_and_created_at"
    t.index ["process_id", "created_at"], name: "index_good_job_executions_on_process_id_and_created_at"
  end

  create_table "good_job_processes", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.jsonb "state"
    t.integer "lock_type", limit: 2
  end

  create_table "good_job_settings", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.text "key"
    t.jsonb "value"
    t.index ["key"], name: "index_good_job_settings_on_key", unique: true
  end

  create_table "good_jobs", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.text "queue_name"
    t.integer "priority"
    t.jsonb "serialized_params"
    t.datetime "scheduled_at"
    t.datetime "performed_at"
    t.datetime "finished_at"
    t.text "error"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.uuid "active_job_id"
    t.text "concurrency_key"
    t.text "cron_key"
    t.uuid "retried_good_job_id"
    t.datetime "cron_at"
    t.uuid "batch_id"
    t.uuid "batch_callback_id"
    t.boolean "is_discrete"
    t.integer "executions_count"
    t.text "job_class"
    t.integer "error_event", limit: 2
    t.text "labels", array: true
    t.uuid "locked_by_id"
    t.datetime "locked_at"
    t.index ["active_job_id", "created_at"], name: "index_good_jobs_on_active_job_id_and_created_at"
    t.index ["batch_callback_id"], name: "index_good_jobs_on_batch_callback_id", where: "(batch_callback_id IS NOT NULL)"
    t.index ["batch_id"], name: "index_good_jobs_on_batch_id", where: "(batch_id IS NOT NULL)"
    t.index ["concurrency_key", "created_at"], name: "index_good_jobs_on_concurrency_key_and_created_at"
    t.index ["concurrency_key"], name: "index_good_jobs_on_concurrency_key_when_unfinished", where: "(finished_at IS NULL)"
    t.index ["cron_key", "created_at"], name: "index_good_jobs_on_cron_key_and_created_at_cond", where: "(cron_key IS NOT NULL)"
    t.index ["cron_key", "cron_at"], name: "index_good_jobs_on_cron_key_and_cron_at_cond", unique: true, where: "(cron_key IS NOT NULL)"
    t.index ["finished_at"], name: "index_good_jobs_jobs_on_finished_at", where: "((retried_good_job_id IS NULL) AND (finished_at IS NOT NULL))"
    t.index ["labels"], name: "index_good_jobs_on_labels", where: "(labels IS NOT NULL)", using: :gin
    t.index ["locked_by_id"], name: "index_good_jobs_on_locked_by_id", where: "(locked_by_id IS NOT NULL)"
    t.index ["priority", "created_at"], name: "index_good_job_jobs_for_candidate_lookup", where: "(finished_at IS NULL)"
    t.index ["priority", "created_at"], name: "index_good_jobs_jobs_on_priority_created_at_when_unfinished", order: { priority: "DESC NULLS LAST" }, where: "(finished_at IS NULL)"
    t.index ["priority", "scheduled_at"], name: "index_good_jobs_on_priority_scheduled_at_unfinished_unlocked", where: "((finished_at IS NULL) AND (locked_by_id IS NULL))"
    t.index ["queue_name", "scheduled_at"], name: "index_good_jobs_on_queue_name_and_scheduled_at", where: "(finished_at IS NULL)"
    t.index ["scheduled_at"], name: "index_good_jobs_on_scheduled_at", where: "(finished_at IS NULL)"
  end

  create_table "homebrew_book_items", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "homebrew_book_id", null: false
    t.uuid "itemable_id", null: false
    t.string "itemable_type", null: false
    t.index ["homebrew_book_id"], name: "index_homebrew_book_items_on_homebrew_book_id"
    t.index ["itemable_id", "itemable_type"], name: "index_homebrew_book_items_on_itemable_id_and_itemable_type"
  end

  create_table "homebrew_books", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "user_id", null: false
    t.string "name", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "provider", null: false
    t.boolean "shared"
    t.boolean "public", default: false, null: false, comment: "Открыть доступ для сторонних пользователей"
    t.integer "upvotes_count", default: 0, null: false
    t.index ["shared"], name: "index_homebrew_books_on_shared", where: "(shared IS NOT NULL)"
    t.index ["user_id"], name: "index_homebrew_books_on_user_id"
  end

  create_table "homebrew_publications", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "user_id", null: false
    t.string "parent_type", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.jsonb "errors_list", default: {}, null: false
    t.datetime "completed_at"
    t.string "provider"
    t.index ["user_id"], name: "index_homebrew_publications_on_user_id"
  end

  create_table "homebrew_subclasses", id: :uuid, default: -> { "gen_random_uuid()" }, comment: "Кастомные подклассы", force: :cascade do |t|
    t.uuid "user_id", null: false
    t.string "class_name", null: false, comment: "Название класса или ID кастомного класса"
    t.string "type", null: false, comment: "Отношение к игровой системе"
    t.string "name", null: false
    t.jsonb "data", default: {}, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.boolean "public", default: false, null: false, comment: "Открыть доступ для сторонних пользователей"
    t.datetime "discarded_at"
    t.index ["discarded_at"], name: "index_homebrew_subclasses_on_discarded_at"
    t.index ["user_id"], name: "index_homebrew_subclasses_on_user_id"
  end

  create_table "homebrews", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "user_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.jsonb "title", default: {}, null: false
    t.jsonb "description", default: {}, null: false
    t.jsonb "info", default: {}, null: false
    t.string "type", null: false
    t.boolean "public", default: false, null: false
    t.datetime "discarded_at"
    t.uuid "homebrew_id"
    t.integer "upvotes_count", default: 0, null: false
    t.index ["discarded_at"], name: "index_homebrews_on_discarded_at"
    t.index ["homebrew_id"], name: "index_homebrews_on_homebrew_id", where: "(homebrew_id IS NOT NULL)"
    t.index ["type"], name: "index_homebrews_on_type"
    t.index ["user_id"], name: "index_homebrews_on_user_id"
  end

  create_table "item_recipes", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "tool_id", null: false
    t.uuid "item_id", null: false
    t.jsonb "info", default: {}, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.uuid "user_id"
    t.boolean "public", default: false
    t.index ["tool_id", "item_id"], name: "index_item_recipes_on_tool_id_and_item_id", unique: true
    t.index ["user_id"], name: "index_item_recipes_on_user_id"
  end

  create_table "items", id: :uuid, default: -> { "gen_random_uuid()" }, comment: "Предметы", force: :cascade do |t|
    t.string "type", null: false
    t.string "kind", null: false, comment: "Тип предмета"
    t.jsonb "name", default: {}, null: false
    t.jsonb "data", default: {}, null: false, comment: "Свойства предмета"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "slug"
    t.jsonb "info", default: {}, null: false
    t.uuid "user_id"
    t.uuid "itemable_id"
    t.string "itemable_type"
    t.jsonb "description", default: {"en" => "", "ru" => ""}, null: false
    t.boolean "public", default: false, null: false, comment: "Открыть доступ для сторонних пользователей"
    t.jsonb "modifiers", default: {}, null: false
    t.datetime "discarded_at"
    t.integer "charges"
    t.integer "upvotes_count", default: 0, null: false
    t.string "external_source"
    t.string "external_id"
    t.index ["discarded_at"], name: "index_items_on_discarded_at"
    t.index ["external_source", "external_id"], name: "index_items_on_external_source_and_external_id", unique: true, where: "((external_source IS NOT NULL) AND (external_id IS NOT NULL))"
    t.index ["itemable_id", "itemable_type"], name: "index_items_on_itemable_id_and_itemable_type", where: "((itemable_id IS NOT NULL) AND (itemable_type IS NOT NULL))"
    t.index ["slug"], name: "index_items_on_slug"
    t.index ["user_id"], name: "index_items_on_user_id"
  end

  create_table "loot_table_items", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "loot_table_id", null: false
    t.uuid "item_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["loot_table_id", "item_id"], name: "index_loot_table_items_on_loot_table_id_and_item_id", unique: true
  end

  create_table "loot_tables", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.string "provider", null: false
    t.string "source", null: false
    t.string "external_id", null: false
    t.jsonb "title", default: {}, null: false
    t.string "mode", null: false
    t.jsonb "configuration", default: {}, null: false
    t.string "data_version"
    t.boolean "active", default: true, null: false
    t.datetime "last_seen_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["provider", "active"], name: "index_loot_tables_on_provider_and_active"
    t.index ["provider", "source", "external_id"], name: "index_loot_tables_on_provider_and_source_and_external_id", unique: true
  end

  create_table "notifications", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.text "value", null: false
    t.string "locale", null: false, comment: "Локаль пользователя для получения"
    t.string "targets", default: [], null: false, comment: "Получатели отправлений", array: true
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
  end

  create_table "spells", id: :uuid, default: -> { "gen_random_uuid()" }, comment: "Заклинания", force: :cascade do |t|
    t.string "type", null: false
    t.jsonb "name", default: {}, null: false
    t.jsonb "data", default: {}, null: false, comment: "Свойства заклинания"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "slug", null: false
    t.string "available_for", array: true
    t.index ["slug"], name: "index_spells_on_slug"
  end

  create_table "upvotes", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "user_id", null: false
    t.uuid "upvoteable_id", null: false
    t.string "upvoteable_type", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["user_id", "upvoteable_id", "upvoteable_type"], name: "index_upvotes_on_user_id_and_upvoteable_id_and_upvoteable_type", unique: true
  end

  create_table "user_books", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "user_id", null: false
    t.uuid "homebrew_book_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["user_id", "homebrew_book_id"], name: "index_user_books_on_user_id_and_homebrew_book_id", unique: true
  end

  create_table "user_feedbacks", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "user_id", null: false
    t.text "value"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
  end

  create_table "user_homebrews", id: :uuid, default: -> { "gen_random_uuid()" }, comment: "Заранее сформированный список всех доступных homebrew", force: :cascade do |t|
    t.uuid "user_id", null: false
    t.jsonb "data", default: {}, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["user_id"], name: "index_user_homebrews_on_user_id"
  end

  create_table "user_identities", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "user_id", null: false
    t.integer "provider", null: false
    t.string "uid", null: false
    t.string "username"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "first_name"
    t.string "last_name"
    t.boolean "active", default: true, null: false
    t.index ["provider", "uid"], name: "index_user_identities_on_provider_and_uid", unique: true
    t.index ["user_id"], name: "index_user_identities_on_user_id"
  end

  create_table "user_notifications", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "user_id", null: false
    t.boolean "read", default: false, null: false
    t.string "title", null: false
    t.text "value", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["user_id"], name: "index_user_notifications_on_user_id"
  end

  create_table "user_platforms", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "user_id", null: false
    t.string "name", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["user_id", "name"], name: "index_user_platforms_on_user_id_and_name", unique: true
  end

  create_table "user_sessions", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.uuid "user_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["user_id"], name: "index_user_sessions_on_user_id"
  end

  create_table "users", id: :uuid, default: -> { "gen_random_uuid()" }, force: :cascade do |t|
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "locale", default: "en", null: false
    t.string "password_digest"
    t.string "username"
    t.boolean "admin", default: false, null: false
    t.integer "color_schema"
    t.datetime "discarded_at"
    t.datetime "homebrew_updated_at"
    t.jsonb "provider_locales", default: {}, comment: "Альтернативные переводы"
    t.boolean "russian_login", default: false, null: false
    t.string "color_theme", default: "crimson"
    t.index ["discarded_at"], name: "index_users_on_discarded_at"
    t.index ["username"], name: "index_users_on_username", unique: true, where: "(username IS NOT NULL)"
  end

  add_foreign_key "active_storage_attachments", "active_storage_blobs", column: "blob_id"
  add_foreign_key "active_storage_variant_records", "active_storage_blobs", column: "blob_id"
end
