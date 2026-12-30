# frozen_string_literal: true

module ResourcesContext
  class AddCommand < BaseCommand
    include Deps[
      attach_resource: 'commands.resources_context.attach'
    ]

    use_contract do
      Kinds = Dry::Types['strict.string'].enum('simple', 'bar', 'slots', 'binary')

      params do
        required(:resourceable).filled(type_included_in?: [::Character, ::Campaign])
        required(:name).filled(:string, max_size?: 25)
        required(:max_value).filled(:integer, gteq?: 1)
        optional(:kind).filled(Kinds)
      end
    end

    private

    def do_prepare(input)
      input[:name] = sanitize(input[:name])
    end

    def do_persist(input)
      result = ::CustomResource.create!(input)

      attach_resource.call(character: input[:resourceable], custom_resource: result) if input[:resourceable].is_a?(::Character)

      { result: result }
    end
  end
end
