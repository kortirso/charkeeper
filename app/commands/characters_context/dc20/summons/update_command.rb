# frozen_string_literal: true

module CharactersContext
  module Dc20
    module Summons
      class UpdateCommand < BaseCommand
        use_contract do
          params do
            required(:summon).filled(type?: ::Dc20::Summon)
            required(:operation).filled(:string, included_in?: %w[edit summon dismiss damage heal])
            optional(:name).filled(:string, max_size?: 50)
            optional(:ancestry_features).hash
            optional(:instance_id).filled(:string)
          end
        end

        private

        def do_persist(input)
          summon = input[:summon]
          summon.with_lock do
            if input[:operation] == 'edit'
              edit(summon, input)
            else
              update_instances(summon, input[:operation], input[:instance_id])
            end
          end
        end

        def edit(summon, input)
          counts = input.fetch(:ancestry_features, {})
          return invalid unless input[:name] && ::Dc20::Summon.valid_traits?(summon.data.kind, counts)

          summon.update!(
            name: input[:name],
            data: summon.data.attributes.merge(
              'health' => summon.instances, 'ancestry_features' => counts.transform_values(&:to_i)
            )
          )
          { result: summon }
        end

        def update_instances(summon, operation, instance_id)
          instances = summon.instances
          if operation == 'summon'
            max = summon.decorator.max_health
            instances << {
              'id' => SecureRandom.uuid, 'current' => max, 'temp' => 0, 'max' => max,
              'ancestry_features' => summon.data.ancestry_features.to_h
            }
          else
            instance = instances.find { |health| health['id'] == instance_id }
            return invalid unless instance

            change_health(instances, instance, operation)
          end

          summon.update!(data: summon.data.attributes.merge('health' => instances))
          { result: summon }
        end

        def change_health(instances, instance, operation)
          case operation
          when 'dismiss'
            instances.delete(instance)
          when 'damage'
            if instance['temp'].to_i.positive?
              instance['temp'] -= 1
            else
              instance['current'] -= 1
              instances.delete(instance) if instance['current'] <= 0
            end
          when 'heal'
            instance['current'] = [instance['current'] + 1, instance['max']].min
          end
        end

        def invalid
          errors = [I18n.t('validation_error')]
          { errors: errors, errors_list: errors }
        end
      end
    end
  end
end
