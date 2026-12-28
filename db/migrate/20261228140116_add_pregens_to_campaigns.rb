class AddPregensToCampaigns < ActiveRecord::Migration[8.1]
  def change
    add_column :campaigns, :pregens, :boolean, default: false, comment: 'Возможность передавать персонажей'
  end
end
