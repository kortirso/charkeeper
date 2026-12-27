# frozen_string_literal: true

module Web
  class PlatformsController < Web::BaseController
    rate_limit to: 20, within: 1.minute, by: -> { request.ip }, name: 'platform-short-term'

    skip_before_action :authenticate

    def dnd; end

    def pathfinder2; end

    def daggerheart; end

    def cosmere; end

    def nimble; end

    def dc20; end

    def fate; end

    def cthulhu7; end
  end
end
