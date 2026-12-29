# frozen_string_literal: true

module Web
  class CharactersController < Web::BaseController
    rate_limit to: 30, within: 1.minute, by: -> { request.ip }, name: 'characters', only: :show

    skip_before_action :authenticate
    skip_before_action :update_locale
    before_action :find_character

    def show
      respond_to do |format|
        format.json do
          render json: SheetsContext::Json::Generate.new.call(character: @character), status: :ok
        end
        format.pdf do
          send_data(
            character_pdf,
            type: 'application/pdf',
            disposition: params[:inline] == '1' ? 'inline' : 'attachment',
            filename: "#{@character.name}.pdf"
          )
        end
      end
    end

    private

    def character_pdf
      if SheetsContextV2::Pdf::Generate.supports?(@character, version: params[:version])
        SheetsContextV2::Pdf::Generate.new.call(character: @character, locale: params[:locale])
      else
        SheetsContext::Pdf::Generate.new.call(character: @character)
      end
    end

    def find_character
      @character = Character.find(params.expect(:id))
    end
  end
end
