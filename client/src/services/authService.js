/**
 * @module AuthService
 * @author Developer 1 (Front-End & UX Integration Lead)
 * @description REST client for user registration, login, demo role switching, and profile hydration.
 */
import { http } from '../api/http';

export async function loginRequest(credentials) {
  return http.post('/auth/login', credentials, { skipAuthRedirect: true });
}

export async function registerRequest(payload) {
  return http.post('/auth/register', payload, { skipAuthRedirect: true });
}

export async function demoLoginRequest(role) {
  return http.post('/auth/demo', { role }, { skipAuthRedirect: true });
}

export async function fetchCurrentUser() {
  return http.get('/auth/me', { skipAuthRedirect: true });
}
