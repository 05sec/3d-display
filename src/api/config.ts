/**
 * API 配置
 */
export const API_CONFIG = {
  baseUrl: 'http://192.168.112.75:32051',
  token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJJbmZvIjp7IlVJRCI6IjAxS01URkYyMVlFMUZIWlNEUEYyQkFEU0VCIiwiSXNSZWZyZXNoVG9rZW4iOmZhbHNlLCJBZGRpdGlvbmFsRmVhdHVyZUxpc3QiOm51bGx9LCJleHAiOjE3NzUwMzMzNzgsImlhdCI6MTc3NDk0Njk3OCwiaXNzIjoieXV5aW4ifQ.0wQcYyVUnUMDqrJoCzCUtf6kaLYkWEmzE1Hu2oVdXEs',
  username: 'admin@example.com',
  password: '8chwmad5PdvzgZH5'
};

/**
 * 更新 API 配置
 */
export function updateApiConfig(baseUrl?: string, token?: string, username?: string, password?: string) {
  if (baseUrl) {
    API_CONFIG.baseUrl = baseUrl;
  }
  if (token) {
    API_CONFIG.token = token;
  }
  if (username) {
    API_CONFIG.username = username;
  }
  if (password) {
    API_CONFIG.password = password;
  }
}
