class AddKindToCustomResources < ActiveRecord::Migration[8.1]
  def change
    add_column :custom_resources, :kind, :integer, limit: 2, null: false, default: 1

    safety_assured do
      remove_column :custom_resources, :resets
      remove_column :custom_resources, :reset_direction
    end
  end
end
