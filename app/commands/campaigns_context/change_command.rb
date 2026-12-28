# frozen_string_literal: true

module CampaignsContext
  class ChangeCommand < BaseCommand
    use_contract do
      params do
        required(:campaign).filled(type?: Campaign)
        required(:pregens).filled(:bool)
      end
    end

    private

    def do_persist(input)
      input[:campaign].update!(input.except(:campaign))

      { result: input[:campaign] }
    end
  end
end
