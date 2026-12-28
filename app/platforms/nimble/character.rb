# frozen_string_literal: true

module Nimble
  class CharacterData
    include StoreModel::Model

    attribute :level, :integer, default: 1
    attribute :size, :string
    attribute :ancestry, :string
    attribute :main_class, :string
    attribute :subclass, :string
    attribute :abilities, array: true, default: { 'str' => 2, 'dex' => 2, 'int' => 0, 'wil' => -1 }
    attribute :health, array: true, default: { 'current' => 1, 'temp' => 0, 'max' => 1 }
    attribute :skill_levels, array: true, default: {} # { 'medicine' => 1 } владение навыками
    attribute :hit_die_spent, :integer, default: 0
    attribute :wounds_spent, :integer, default: 0
    attribute :mana_spent, :integer, default: 0
    attribute :languages, array: true, default: []
    attribute :weapons, array: true, default: []
    attribute :conditions, array: true, default: []
    attribute :separate_shield, :boolean, default: false
    attribute :selected_features, array: true, default: {} # { 'fighting_style' => ['fighting_style_defense'] }
    attribute :learned_spells, array: true, default: {} # { 'fire' => [] }
    attribute :money, :integer, default: 0
    attribute :direbeast_form, :string
    # доступные очки для распределения
    attribute :guide_step, :integer # этап помощи при создании персонажа
    attribute :skill_points, :integer, default: 4
    attribute :key_points, :integer, default: 0
    attribute :secondary_points, :integer, default: 0
  end

  class Character < Character
    def self.config
      PlatformConfig.data('nimble')
    end

    def self.sizes
      config['sizes']
    end

    def self.ancestries
      config['ancestries']
    end

    def self.ancestry_info(race_value)
      config.dig('ancestries', race_value)
    end

    def self.classes_info
      config['classes']
    end

    def self.class_info(class_value)
      config.dig('classes', class_value)
    end

    def self.abilities
      config['abilities']
    end

    def self.subclass_origin(subclass)
      { 'sky_storm' => 'sky_and_storm', 'fang_claw' => 'fang_and_claw' }.fetch(subclass, subclass)
    end

    attribute :data, Nimble::CharacterData.to_type

    def decorator(simple: false, version: nil, skip: [])
      NimbleDecorator.new.call(character: self, simple: simple, version: version, skip: skip)
    end

    def ancestry_name
      default = ::Nimble::Character.ancestry_info(data.ancestry)
      return translate(default['name']) if default

      translate(nimble_names.fetch_item(key: :ancestries, id: data.ancestry)[:name])
    end

    private

    def nimble_names = Charkeeper::Container.resolve('cache.nimble_names')
  end
end
