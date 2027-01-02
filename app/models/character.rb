# frozen_string_literal: true

class Character < ApplicationRecord
  has_one_attached :avatar
  has_one_attached :temp_avatar

  belongs_to :user
  belongs_to :parent, class_name: 'Character', optional: true, inverse_of: :children

  has_many :children, class_name: 'Character', foreign_key: :parent_id, inverse_of: :parent, dependent: :destroy

  has_many :spells, class_name: '::Character::Spell', dependent: :destroy
  has_many :items, class_name: '::Character::Item', dependent: :destroy
  has_many :formulas, class_name: '::Character::Formula', dependent: :destroy
  has_many :notes, class_name: '::Character::Note', dependent: :destroy
  has_many :bonuses, class_name: '::Character::Bonus', as: :bonusable, dependent: :destroy
  has_many :feats, class_name: '::Character::Feat', dependent: :destroy
  has_many :feat_items, class_name: '::Feat', through: :feats, source: :items
  has_one :companion, class_name: '::Character::Companion', dependent: :destroy

  has_many :resources, class_name: '::Character::Resource', dependent: :destroy
  has_many :custom_resources, as: :resourceable, dependent: :destroy

  has_many :campaign_characters, class_name: '::Campaign::Character', dependent: :destroy
  has_many :campaigns, through: :campaign_characters
  has_many :channels, through: :campaigns

  scope :parents, -> { where(parent_id: nil) }
  scope :in_list_order, -> { order(position: :asc, created_at: :desc, id: :asc) }

  scope :dnd, -> { where(type: %w[Dnd5::Character Dnd2024::Character]) }
  scope :dnd5, -> { where(type: 'Dnd5::Character') }
  scope :dnd2024, -> { where(type: 'Dnd2024::Character') }
  scope :pathfinder2, -> { where(type: 'Pathfinder2::Character') }
  scope :daggerheart, -> { where(type: 'Daggerheart::Character') }
  scope :dc20, -> { where(type: 'Dc20::Character') }
  scope :dc20_wild_form, -> { where(type: 'Dc20::WildForm') }
  scope :dc20_summon, -> { where(type: 'Dc20::Summon') }
  scope :fate, -> { where(type: 'Fate::Character') }
  scope :fallout, -> { where(type: 'Fallout::Character') }
  scope :cosmere, -> { where(type: 'Cosmere::Character') }
  scope :cthulhu7, -> { where(type: 'Cthulhu7::Character') }
  scope :nimble, -> { where(type: 'Nimble::Character') }

  def decorator = raise NotImplementedError
end
