# frozen_string_literal: true

module PlatformConfig
  extend self

  def data(provider, version: '0.4.12')
    Rails.cache.fetch("v2/#{provider}/#{version}", expires_in: 3.days) { load_data(provider) }
  end

  private

  def load_data(provider)
    JSON.parse(Rails.root.join("app/javascript/applications/CharKeeperApp/v2/data/#{provider}.json").read)
  end
end
