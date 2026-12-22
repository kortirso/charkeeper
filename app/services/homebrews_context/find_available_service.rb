# frozen_string_literal: true

module HomebrewsContext
  class FindAvailableService
    def call(user_id:) # rubocop: disable Metrics/MethodLength, Metrics/AbcSize
      {
        daggerheart: {
          races: races_with_features(user_id).to_h,
          communities: titles(user_id, ::Daggerheart::Homebrews::Community),
          transformations: titles(user_id, ::Daggerheart::Homebrews::Transformation),
          domains: titles(user_id, ::Daggerheart::Homebrews::Domain).merge(domains_from_classes(user_id)),
          classes: daggerheart_classes(user_id),
          subclasses: daggerheart_subclasses(user_id)
        },
        dnd2024: {
          races: dnd2024_races(user_id),
          classes: dnd2024_classes(user_id),
          subclasses: dnd2024_subclasses(user_id),
          backgrounds: titles(user_id, ::Dnd2024::Homebrews::Background)
        },
        nimble: {
          races: nimble_races(user_id)
        },
        pathfinder2: {
          backgrounds: titles(user_id, ::Pathfinder2::Homebrews::Background),
          classes: pf2_classes(user_id),
          subclasses: pathfinder_subclasses(user_id),
          races: pf2_races(user_id),
          subraces: pf2_subraces(user_id)
        },
        cosmere: {
          settings: titles(user_id, ::Cosmere::Homebrews::Setting),
          cultures: cosmere_only(user_id, ::Cosmere::Homebrews::Culture),
          ancestries: cosmere_only(user_id, ::Cosmere::Homebrews::Ancestry),
          specializations: cosmere_all(user_id, ::Cosmere::Homebrews::Specialization),
          invested_paths: cosmere_all(user_id, ::Cosmere::Homebrews::InvestedPath),
          invested_arts: cosmere_all(user_id, ::Cosmere::Homebrews::InvestedArt),
          paths: cosmere_all(user_id, ::Cosmere::Homebrews::Path)
        }
      }
    end

    private

    def titles(user_id, class_name)
      relation = class_name.kept
      relation.where(user_id: user_id)
        .or(
          relation.where(id: available_books_data(user_id))
        )
        .each_with_object({}) { |item, acc| acc[item.id] = { name: item.title } }
    end

    def races_with_features(...)
      daggerheart_heritages(...).map do |key, values|
        [
          key,
          values.merge(
            features: daggerheart_heritage_features(...)[key] || []
          )
        ]
      end
    end

    def pf2_classes(user_id)
      ::Pathfinder2::Homebrews::Speciality.where(user_id: user_id)
        .or(
          ::Pathfinder2::Homebrews::Speciality.where(id: pathfinder_subclasses(user_id).keys)
        )
        .or(
          ::Pathfinder2::Homebrews::Speciality.where(id: available_books_data(user_id))
        )
        .kept.each_with_object({}) do |item, acc|
          acc[item.id] = {
            name: item.title, main_ability_options: item.info.main_abilities, subclass_title: item.info.subclass_title
          }
        end
    end

    def pathfinder_subclasses(user_id)
      @pathfinder_subclasses ||=
        ::Pathfinder2::Homebrews::Subclass.where(user_id: user_id)
          .or(
            ::Pathfinder2::Homebrews::Subclass.where(id: available_books_data(user_id))
          )
          .kept.each_with_object({}) do |item, acc|
            acc[item.info.class_id] ||= {}
            acc[item.info.class_id][item.id] = { name: item.title }
          end
    end

    def pf2_races(user_id)
      ::Pathfinder2::Homebrews::Race.where(user_id: user_id)
        .or(
          ::Pathfinder2::Homebrews::Race.where(id: pf2_subraces(user_id).keys)
        )
        .kept.each_with_object({}) do |item, acc|
          acc[item.id] = { name: item.title }
        end
    end

    def pf2_subraces(user_id)
      @pf2_subraces ||=
        ::Pathfinder2::Homebrews::Subrace.where(user_id: user_id)
          .or(
            ::Pathfinder2::Homebrews::Subrace.where(id: available_books_data(user_id))
          )
          .kept.each_with_object({}) do |item, acc|
            race_id = item.info.race_id.presence || 'versatile'
            acc[race_id] ||= {}
            acc[race_id][item.id] = { name: item.title }
          end
    end

    def dnd2024_races(user_id)
      ::Dnd2024::Homebrews::Race.where(user_id: user_id)
        .or(
          ::Dnd2024::Homebrews::Race.where(id: available_books_data(user_id))
        )
        .kept.each_with_object({}) do |item, acc|
          acc[item.id] = { name: item.title, sizes: item.info.size, legacies: [] }
        end
    end

    def cosmere_only(user_id, relation)
      relation.where(user_id: user_id)
        .or(
          relation.where(id: available_books_data(user_id))
        )
        .kept.each_with_object({}) do |item, acc|
          acc[item.id] = { name: item.title, only: item.info.only }
        end
    end

    def cosmere_all(user_id, relation)
      relation.where(user_id: user_id)
        .or(
          relation.where(id: available_books_data(user_id))
        )
        .kept.each_with_object({}) do |item, acc|
          acc[item.id] = item.info.attributes.merge({ name: item.title })
        end
    end

    def nimble_races(user_id)
      ::Nimble::Homebrews::Ancestry.where(user_id: user_id)
        .or(
          ::Nimble::Homebrews::Ancestry.where(id: available_books_data(user_id))
        )
        .kept.each_with_object({}) do |item, acc|
          acc[item.id] = { name: item.title, size: item.info.sizes }
        end
    end

    def dnd2024_classes(user_id)
      ::Dnd2024::Homebrews::Speciality.where(user_id: user_id)
        .or(
          ::Dnd2024::Homebrews::Speciality.where(id: dnd2024_subclasses(user_id).keys)
        )
        .kept.each_with_object({}) do |item, acc|
          acc[item.id] = { name: item.title, hit_dice: item.info.hit_dice }
        end
    end

    def dnd2024_subclasses(user_id)
      @dnd2024_subclasses ||=
        ::Dnd2024::Homebrews::Subclass.where(user_id: user_id)
          .or(
            ::Dnd2024::Homebrews::Subclass.where(id: available_books_data(user_id))
          )
          .kept.each_with_object({}) do |item, acc|
            acc[item.info.class_id] ||= {}
            acc[item.info.class_id][item.id] = { name: item.title }
          end
    end

    def daggerheart_heritages(user_id)
      @daggerheart_heritages ||= titles(user_id, ::Daggerheart::Homebrews::Ancestry)
    end

    def daggerheart_heritage_features(...)
      @daggerheart_heritage_features ||=
        ::Daggerheart::Feat
          .where(origin: 0)
          .where(origin_value: daggerheart_heritages(...).keys)
          .order(created_at: :asc)
          .select(:id, :title, :origin_value)
          .each_with_object({}) do |item, acc|
            acc[item.origin_value] ||= []
            acc[item.origin_value].push({ slug: item.id, name: item.title })
          end
    end

    def domains_from_classes(...)
      ::Daggerheart::Homebrews::Domain
        .where(id: daggerheart_classes(...).values.flat_map { |item| item[:domains] }.uniq)
        .each_with_object({}) { |item, acc| acc[item.id] = { name: item.title } }
    end

    def daggerheart_classes(user_id)
      @daggerheart_classes ||=
        ::Daggerheart::Homebrews::Speciality.where(user_id: user_id)
          .or(
            ::Daggerheart::Homebrews::Speciality.where(id: daggerheart_subclasses(user_id).keys)
          )
          .kept.each_with_object({}) do |item, acc|
            acc[item.id] = { name: item.title, domains: item.info.domains }
          end
    end

    def daggerheart_subclasses(user_id)
      @daggerheart_subclasses ||=
        ::Daggerheart::Homebrews::Subclass.where(user_id: user_id)
          .or(
            ::Daggerheart::Homebrews::Subclass.where(id: available_books_data(user_id))
          )
          .kept.each_with_object({}) do |item, acc|
            acc[item.info.class_id] ||= {}
            acc[item.info.class_id][item.id] = { name: item.title, spellcast: item.info.spellcast }
          end
    end

    def available_books_data(user_id)
      @available_books_data ||=
        ::Homebrew::Book::Item
          .where(itemable_type: 'Homebrew')
          .where(homebrew_book_id: ::User::Book.where(user_id: user_id).select(:homebrew_book_id))
          .pluck(:itemable_id)
    end
  end
end
