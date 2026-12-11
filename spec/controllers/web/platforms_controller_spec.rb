# frozen_string_literal: true

describe Web::PlatformsController do
  describe 'GET#pathfinder2' do
    it 'returns data' do
      get :pathfinder2

      expect(response).to have_http_status :ok
    end
  end

  describe 'GET#daggerheart' do
    it 'returns data' do
      get :daggerheart

      expect(response).to have_http_status :ok
    end
  end

  describe 'GET#cosmere' do
    it 'returns data' do
      get :cosmere

      expect(response).to have_http_status :ok
    end
  end

  describe 'GET#nimble' do
    it 'returns data' do
      get :nimble

      expect(response).to have_http_status :ok
    end
  end

  describe 'GET#dc20' do
    it 'returns data' do
      get :dc20

      expect(response).to have_http_status :ok
    end
  end

  describe 'GET#fate' do
    it 'returns data' do
      get :fate

      expect(response).to have_http_status :ok
    end
  end

  describe 'GET#cthulhu7' do
    it 'returns data' do
      get :cthulhu7

      expect(response).to have_http_status :ok
    end
  end
end
