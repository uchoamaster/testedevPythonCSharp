/**
 * Cliente Axios para o Auth Service (C#).
 * Endpoints: /api/auth/register, /api/auth/login, /api/auth/refresh
 */
import axios from 'axios'
import type { AuthTokens } from '../types'

const authAxios = axios.create({
  baseURL: import.meta.env.VITE_AUTH_API_URL ?? 'http://localhost:5001',
})

/** Registra um novo usuário. */
export async function register(email: string, password: string): Promise<void> {
  await authAxios.post('/api/auth/register', { email, password })
}

/** Autentica o usuário e retorna os tokens. */
export async function login(email: string, password: string): Promise<AuthTokens> {
  const { data } = await authAxios.post<AuthTokens>('/api/auth/login', { email, password })
  return data
}

/** Renova o access token usando o refresh token. */
export async function refreshAccessToken(refreshToken: string): Promise<AuthTokens> {
  const { data } = await authAxios.post<AuthTokens>('/api/auth/refresh', { refreshToken })
  return data
}
