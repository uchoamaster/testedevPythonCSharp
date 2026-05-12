/**
 * Cliente Axios para o Reservations Service (Python / FastAPI).
 * Todas as requisições enviam o JWT no header Authorization: Bearer <token>.
 */
import axios from 'axios'
import type { Location, Reservation, ReservationFormData, Room } from '../types'

const reservationsAxios = axios.create({
  baseURL: import.meta.env.VITE_RESERVATIONS_API_URL ?? 'http://localhost:8000',
})

/** Define (ou remove) o JWT Bearer token nos headers padrão da instância Axios. */
export function setAuthToken(token: string | null): void {
  if (token) {
    reservationsAxios.defaults.headers.common['Authorization'] = `Bearer ${token}`
  } else {
    delete reservationsAxios.defaults.headers.common['Authorization']
  }
}

// ---------------------------------------------------------------------------
// Locations
// ---------------------------------------------------------------------------

export async function getLocations(): Promise<Location[]> {
  const { data } = await reservationsAxios.get<Location[]>('/api/locations')
  return data
}

export async function createLocation(name: string, address?: string): Promise<Location> {
  const { data } = await reservationsAxios.post<Location>('/api/locations', { name, address })
  return data
}

// ---------------------------------------------------------------------------
// Rooms
// ---------------------------------------------------------------------------

export async function getRooms(locationId?: number): Promise<Room[]> {
  const params = locationId !== undefined ? { location_id: locationId } : {}
  const { data } = await reservationsAxios.get<Room[]>('/api/rooms', { params })
  return data
}

// ---------------------------------------------------------------------------
// Reservations
// ---------------------------------------------------------------------------

export async function getReservations(): Promise<Reservation[]> {
  const { data } = await reservationsAxios.get<Reservation[]>('/api/reservations')
  return data
}

export async function getReservation(id: number): Promise<Reservation> {
  const { data } = await reservationsAxios.get<Reservation>(`/api/reservations/${id}`)
  return data
}

export async function createReservation(payload: ReservationFormData): Promise<Reservation> {
  const { data } = await reservationsAxios.post<Reservation>('/api/reservations', payload)
  return data
}

export async function updateReservation(
  id: number,
  payload: Partial<ReservationFormData>,
): Promise<Reservation> {
  const { data } = await reservationsAxios.put<Reservation>(`/api/reservations/${id}`, payload)
  return data
}

export async function deleteReservation(id: number): Promise<void> {
  await reservationsAxios.delete(`/api/reservations/${id}`)
}

/** (Bônus) Remove múltiplas reservas em uma única requisição. */
export async function bulkDeleteReservations(ids: number[]): Promise<void> {
  await reservationsAxios.delete('/api/reservations/bulk', { data: { ids } })
}
