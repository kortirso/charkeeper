# frozen_string_literal: true

# simplecov:disable
if Rails.env.production? || Rails.env.ru_production?
  GoodJob::Engine.middleware.use(Rack::Auth::Basic) do |username, password|
    ActiveSupport::SecurityUtils.secure_compare(Rails.application.credentials.admin.username, username) &
      ActiveSupport::SecurityUtils.secure_compare(Rails.application.credentials.admin.password, password)
  end
end

Rails.application.configure do
  config.good_job.enable_cron = Rails.env.in?(%w[production ru_production local_production])
  config.good_job.cron = {
    sync_daggerheart_loot_tables: {
      cron: '15 */12 * * *',
      class: 'LootTablesContext::SyncJob',
      description: 'Refresh Daggerheart external loot tables'
    }
  }
end
# simplecov:enable
