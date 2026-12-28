# frozen_string_literal: true

module CampaignsContext
  module Characters
    class TakeCommand < BaseCommand
      use_contract do
        params do
          required(:character).filled(type?: Character)
          required(:user).filled(type?: User)
        end
      end

      private

      def do_persist(input)
        input[:character].update!(user: input[:user])

        { result: input[:character] }
      end
    end
  end
end
