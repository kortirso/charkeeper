# frozen_string_literal: true

module Frontend
  class BotsController < Frontend::BaseController
    include Deps[
      handle_command: 'services.bot_context_v2.handle_command',
      handle_service: 'services.bot_context.handle'
    ]

    def create
      if params[:values]
        return render json: { result: structured_rolls }, status: :ok
      end

      render json: handle_service.call(
        source: (params[:source] || :web).to_sym, message: params[:value], data: { user: current_user, character: character }
      ), status: :ok
    end

    private

    def structured_rolls
      Array(params[:values]).map do |message|
        command, *arguments = message.to_s.split
        next { errors: ['Invalid command'] } unless command == '/roll'

        command_result = handle_command.call(command: command, arguments: arguments, character: nil)
        command_result[:errors] ? { errors: command_result[:errors] } : { result: command_result[:result] }
      end
    end

    def character
      current_user.characters.find_by(id: params[:character_id]) if params[:character_id]
    end
  end
end
