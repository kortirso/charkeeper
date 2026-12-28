# frozen_string_literal: true

Rails.application.routes.draw do
  ActiveAdmin.routes(self)

  mount SolidErrors::Engine, at: 'solid_errors'
  mount GoodJob::Engine, at: 'good_job'
  mount PgHero::Engine, at: 'pghero'
  mount ActionCable.server, at: '/cable'

  get 'web_telegram', to: 'web_telegram#index'

  namespace :adminbook do
    resources :homebrews, only: %i[edit update] do
      get 'download_report', to: 'reports#download'
    end
    namespace :users do
      resources :notifications, except: %i[show]
      resources :identities, only: %i[index]
      resources :platforms, only: %i[index]
    end
    resources :campaigns, only: %i[index]
    resources :users, only: %i[index]
    resources :feedbacks, only: %i[index]
    resources :notifications, only: %i[index new create]

    namespace :nimble do
      resources :characters, only: %i[index]
    end
    namespace :cosmere do
      resources :characters, only: %i[index]
    end
    namespace :fallout do
      resources :characters, only: %i[index]
    end
    namespace :fate do
      resources :characters, only: %i[index]
    end
    namespace :dc20 do
      resources :characters, only: %i[index]
    end
    namespace :dnd5 do
      resources :characters, only: %i[index]
    end
    namespace :dnd2024 do
      resources :characters, only: %i[index]
      resources :recipes, only: %i[index new create]
    end
    namespace :pathfinder2 do
      resources :characters, only: %i[index]
    end
    namespace :cthulhu7 do
      resources :characters, only: %i[index]
    end
    namespace :daggerheart do
      resources :characters, only: %i[index]
      resources :recipes, only: %i[index new create]

      namespace :homebrew do
        resources :books, only: %i[index]
        resources :races, only: %i[index]
        resources :communities, only: %i[index]
        resources :transformations, only: %i[index]
        resources :domains, only: %i[index]
        resources :specialities, only: %i[index]
        resources :subclasses, only: %i[index]
        resources :domains, only: %i[index]
        resources :mechanics, only: %i[index]
        resources :feats, only: %i[index]
        resources :items, only: %i[index]
      end
    end

    resources :items, except: %i[show]
    resources :spells, except: %i[show]
    resources :feats, except: %i[show]

    get '/', to: 'welcome#index'
  end

  namespace :frontend do
    namespace :bots do
      resources :characters, only: %i[] do
        post :create, on: :member
      end
    end
    resources :bots, only: %i[create]
    namespace :homebrews do
      resources :books, only: %i[index update]
      get ':provider', to: 'list#index'
    end
    resources :homebrews, only: %i[index]

    scope module: :users do
      resource :signin, only: %i[create destroy]
      resources :signup, only: %i[create]
    end

    resources :auth, only: %i[create]
    namespace :characters do
      resources :import, only: %i[create]
      resources :reorder, only: %i[create]
    end
    resources :characters, only: %i[index show destroy] do
      resources :notes, only: %i[index create update destroy], module: 'characters'
      resources :resources, only: %i[create update destroy], module: 'characters'
      resources :custom_resources, only: %i[index create update destroy], module: 'characters'
      resources :reset, only: %i[create], module: 'characters'

      scope ':provider' do
        resources :items, only: %i[index create update destroy], module: 'characters' do
          resources :consume, only: %i[create], module: 'items'
        end
        resources :bonuses, only: %i[index create update destroy], module: 'characters' do
          resources :consume, only: %i[create], module: 'bonuses'
        end
        resources :feats, only: %i[create update destroy], module: 'characters' do
          resource :change, only: %i[update], module: 'feats'
        end
      end
    end

    get ':provider/items', to: 'items#index'
    namespace :info do
      resources :items, only: %i[show]
    end
    resource :users, only: %i[update destroy] do
      resources :identities, only: %i[destroy], module: 'users'
      resources :feedbacks, only: %i[create], module: 'users'
      resources :notifications, only: %i[index], module: 'users' do
        get 'unread', on: :collection
      end
      resources :monitoring, only: %i[create], module: 'users'
      resource :info, only: %i[show], module: 'users'
    end

    namespace :dnd5 do
      namespace :config do
        resources :conditions, only: %i[index]
      end
      resources :characters, only: %i[create update] do
        post :import, on: :collection
        resources :spells, only: %i[index create update destroy], module: 'characters'
        resources :rest, only: %i[create], module: 'characters'
        resources :health, only: %i[create], module: 'characters'
      end
      resources :spells, only: %i[index]
    end

    namespace :dnd2024 do
      namespace :config do
        resources :conditions, only: %i[index]
      end
      resources :characters, only: %i[create update] do
        post :import, on: :collection
        scope module: :characters do
          resources :spells, only: %i[index create update destroy]
          resources :rest, only: %i[create]
          resources :craft, only: %i[index create]
          resources :talents, only: %i[index create]
          resources :homebrew_items, only: %i[create]
          resources :items, only: %i[] do
            resources :upgrade, only: %i[create], module: :items
          end
        end
      end
      resources :spells, only: %i[index show]
    end

    namespace :pathfinder2 do
      namespace :config do
        resources :conditions, only: %i[index]
      end
      resources :characters, only: %i[create update] do
        scope module: :characters do
          resources :formulas, only: %i[index create destroy] do
            get :find_by_item, on: :collection
          end
          resources :spells, only: %i[index create update destroy]
          resources :health, only: %i[create]
          resources :talents, only: %i[index create destroy]
          resources :rest, only: %i[create]
          resource :companions, only: %i[show create update destroy]
          resource :animals, only: %i[show create update destroy] do
            post :upgrade, on: :collection
          end
          resources :items, only: %i[] do
            resources :upgrade, only: %i[create], module: :items
          end
        end
      end
      resources :spells, only: %i[index show]
      resources :pet_feats, only: %i[index]
    end

    namespace :fate do
      resources :characters, only: %i[create update]
    end

    namespace :cosmere do
      namespace :config do
        resources :conditions, only: %i[index]
      end
      resources :characters, only: %i[create update] do
        scope module: :characters do
          resources :rest, only: %i[create]
          resources :talents, only: %i[index create destroy]
          resources :items, only: %i[] do
            resources :upgrade, only: %i[create], module: :items
          end
        end
      end
    end

    namespace :cthulhu7 do
      resources :characters, only: %i[create update] do
        resources :items, only: %i[], module: 'characters' do
          post :load, on: :collection
        end
        resources :copy, only: %i[create], module: 'characters'
      end
    end

    namespace :fallout do
      resources :characters, only: %i[create update] do
        resources :talents, only: %i[index create], module: 'characters'
      end
    end

    namespace :dc20 do
      namespace :config do
        resources :conditions, only: %i[index]
        resources :summons, only: %i[index]
      end
      resources :characters, only: %i[create update] do
        scope module: :characters do
          resources :ancestries, only: %i[index]
          resources :epic_boons, only: %i[index create]
          resources :wild_forms, only: %i[index create update destroy]
          resources :summons, only: %i[index create update destroy]
          resources :spells, only: %i[index create update destroy] do
            post :clear, on: :collection
          end
          namespace :talents do
            resources :features, only: %i[index]
          end
          resources :items, only: %i[] do
            resources :upgrade, only: %i[create], module: :items
          end
        end
        resources :talents, only: %i[index create], module: 'characters'
        resources :rest, only: %i[create], module: 'characters'
      end
      resources :maneuvers, only: %i[index]
      resources :ancestries, only: %i[index]
      resources :spells, only: %i[index]
      resources :wild_forms, only: %i[index]
      resources :summons, only: %i[index]
    end

    namespace :nimble do
      namespace :config do
        resources :conditions, only: %i[index]
      end
      resources :characters, only: %i[create update] do
        scope module: :characters do
          resources :rest, only: %i[create]
          resources :items, only: %i[] do
            resources :upgrade, only: %i[create], module: :items
          end
        end
      end
      resources :spells, only: %i[index]
    end

    scope ':provider' do
      namespace :tags do
        scope ':type' do
          get ':id', action: :show
        end
      end
    end

    namespace :daggerheart do
      namespace :config do
        resources :beastforms, only: %i[index]
        resources :conditions, only: %i[index]
      end
      resources :characters, only: %i[create update] do
        scope module: :characters do
          resources :loot_items, only: %i[create]
          resources :projects, only: %i[index create update destroy]
          resources :spells, only: %i[index create update destroy]
          resources :rest, only: %i[create]
          resources :craft, only: %i[index create]
          resource :companions, only: %i[show create update destroy]
          resources :homebrew_items, only: %i[create]
          resources :items, only: %i[] do
            resources :upgrade, only: %i[create], module: :items
          end
        end
      end
      resources :spells, only: %i[index]
      resources :loots, only: %i[create]
      resources :loot_tables, only: %i[index] do
        post :roll, on: :member
      end
    end

    resources :campaigns, only: %i[index show create update destroy] do
      resources :notes, only: %i[index create update destroy], module: 'campaigns'
      resource :join, only: %i[show create destroy], module: :campaigns
      resources :takes, only: %i[create], module: 'campaigns'

      scope ':provider' do
        resources :items, only: %i[index create update destroy], module: 'campaigns' do
          post 'send_item', on: :member
        end
      end
    end
  end

  namespace :homebrews_v2 do
    resources :homebrews, only: %i[index show] do
      post :batch_destroy, on: :collection
      post :list, on: :collection
    end
    resources :publications, only: %i[index create destroy]

    namespace :daggerheart do
      resources :characters, only: %i[index show]
      resources :ancestries, only: %i[show destroy]
      resources :communities, only: %i[show destroy]
      resources :transformations, only: %i[show destroy]
      resources :specialities, only: %i[show destroy]
      resources :subclasses, only: %i[show destroy]
      resources :domains, only: %i[show destroy]
      resources :mechanics, only: %i[show destroy]
      resources :books, only: %i[index show create update destroy] do
        get :for_items, on: :collection
      end
      resources :items, only: %i[index show destroy] do
        post :batch_destroy, on: :collection
      end
    end

    namespace :cosmere do
      resources :settings, only: %i[show destroy]
      resources :cultures, only: %i[show destroy]
      resources :ancestries, only: %i[show destroy]
      resources :specializations, only: %i[show destroy]
      resources :invested_paths, only: %i[show destroy]
      resources :paths, only: %i[show destroy]
      resources :invested_arts, only: %i[show destroy]
      resources :books, only: %i[index show create update destroy] do
        get :for_items, on: :collection
      end
      resources :items, only: %i[index show destroy] do
        post :batch_destroy, on: :collection
      end
    end

    namespace :nimble do
      resources :ancestries, only: %i[show destroy]
      resources :books, only: %i[index show create update destroy] do
        get :for_items, on: :collection
      end
      resources :items, only: %i[index show destroy] do
        post :batch_destroy, on: :collection
      end
    end

    namespace :pathfinder2 do
      resources :backgrounds, only: %i[show destroy]
      resources :specialities, only: %i[show destroy]
      resources :subclasses, only: %i[show destroy]
      resources :races, only: %i[show destroy]
      resources :subraces, only: %i[show destroy]
      resources :feats, only: %i[index show destroy]
      resources :spells, only: %i[index show destroy]
      resources :books, only: %i[index show create update destroy] do
        get :for_items, on: :collection
      end
      resources :items, only: %i[index show destroy] do
        post :batch_destroy, on: :collection
      end
    end

    namespace :dnd2024 do
      resources :races, only: %i[show destroy]
      resources :backgrounds, only: %i[show destroy]
      resources :specialities, only: %i[show destroy]
      resources :subclasses, only: %i[show destroy]
      resources :feats, only: %i[index show destroy] do
        post :batch_destroy, on: :collection
      end
      resources :spells, only: %i[index show destroy] do
        post :batch_destroy, on: :collection
      end
      resources :books, only: %i[index show create update destroy] do
        get :for_items, on: :collection
      end
      resources :items, only: %i[index show destroy] do
        post :batch_destroy, on: :collection
      end
    end

    resources :books, only: %i[] do
      resources :items, only: %i[create destroy], module: :books
    end

    namespace :users do
      resources :books, only: %i[update]
      resources :upvotes, only: %i[update]
    end
  end

  namespace :webhooks do
    resource :telegram, only: %i[create]
    resource :discord, only: %i[create]
  end

  namespace :owlbear do
    resources :campaigns, only: %i[show]
  end

  scope '(:locale)', locale: /en|ru|es/, defaults: { locale: nil } do
    scope module: :web do
      get 'auth/:provider/callback', to: 'users/omniauth_callbacks#create'

      scope module: :users do
        resources :recovery, only: %i[new]
        resources :signin, only: %i[new create]
        resources :signup, only: %i[new create]
        resources :external, only: %i[new] unless Rails.env.production?

        get 'logout', to: 'signin#destroy'
      end

      resource :dashboard, only: %i[show]
      resource :dashboard_v1, only: %i[show]
      resource :dashboard_v2, only: %i[show]
      resource :homebrews, only: %i[show]
      resources :characters, only: %i[show]

      resources :campaigns, only: %i[] do
        resource :join, only: %i[show], module: :campaigns
      end

      namespace :platforms do
        get 'dnd'
        get 'pathfinder2'
        get 'daggerheart'
        get 'cosmere'
        get 'nimble'
        get 'dc20'
        get 'fate'
        get 'cthulhu7'
      end

      get 'privacy', to: 'welcome#privacy'
      get 'bot_commands', to: 'welcome#bot_commands'
      get 'tips', to: 'welcome#tips'
      get 'changelogs', to: 'welcome#changelogs'
      get 'too_many_requests', to: 'welcome#too_many_requests'

      get 'close_cookie_banner', to: 'welcome#close_cookie_banner'
    end

    root 'web/welcome#index'
  end
end
