# frozen_string_literal: true

module Dc20FeatureHelpers
  def class_feature(slug, level=1, origin_value: main_class, **attributes)
    create(:dc20_feat, slug: slug, origin_value: origin_value, level: level, **attributes)
  end

  def subclass_feature(owner, slug, level=3, **attributes)
    create(:dc20_feat, origin: 'subclass', origin_value: owner, slug: slug, level: level, **attributes)
  end

  def subclass_ranks(owner, name=owner)
    subclass_feature(owner, "expert_#{name}", 7)
    subclass_feature(owner, "master_#{name}", 10)
  end

  def option(parent, slug, **attributes)
    create(:dc20_option, parent_slug: parent, slug: slug, **attributes)
  end
end
