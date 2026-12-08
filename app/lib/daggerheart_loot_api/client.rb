# frozen_string_literal: true

module DaggerheartLootApi
  class Client < HttpService::Client
    BASE_URL = 'https://daggerheart-loot.pages.dev'

    option :url, default: proc { BASE_URL }

    def rolls(etag: nil)
      request(:get, '/api/v1/rolls', headers: etag ? { 'If-None-Match' => etag } : {})
    end

    def roll(section:, payload: {})
      request(:post, "/api/v1/rolls/#{CGI.escapeURIComponent(section)}", body: payload)
    end

    def record(id:)
      request(:get, "/api/v1/records/#{CGI.escapeURIComponent(id)}")
    end

    private

    def request(method, path, body: nil, headers: {})
      response = connection.public_send(method, path) do |request|
        request.headers.update(headers)
        if body
          request.headers['Content-Type'] = 'application/json'
          request.body = body.to_json
        end
      end

      { status: response.status, body: response.body, etag: response.headers['etag'] }
    end
  end
end
