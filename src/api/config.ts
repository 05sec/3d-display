/**
 * API 配置
 */
export const API_CONFIG = {
  baseUrl: 'http://117.143.94.130:10808',
  token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJJbmZvIjp7IlVJRCI6IjAxSkE0TjdORjVSTk4xWTdFVlZBNTFTUDJBIiwiSXNSZWZyZXNoVG9rZW4iOmZhbHNlLCJBZGRpdGlvbmFsRmVhdHVyZUxpc3QiOm51bGx9LCJleHAiOjE3NzIwMTE5NzAsImlhdCI6MTc2OTQxOTk3MCwiaXNzIjoieXV5aW4ifQ.-wx0nk3GihXKt5kdMSG-JHhQ06EdT00n_6_wQMJ62CQ'
};

/**
 * 更新 API 配置
 */
export function updateApiConfig(baseUrl?: string, token?: string) {
  if (baseUrl) {
    API_CONFIG.baseUrl = baseUrl;
  }
  if (token) {
    API_CONFIG.token = token;
  }
}
