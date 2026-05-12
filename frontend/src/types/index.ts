// Tipos compartilhados entre todos os módulos do front-end.

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  email: string;
  userId: number;
}

export interface Location {
  id: number;
  name: string;
  address?: string;
}

export interface Room {
  id: number;
  name: string;
  capacity?: number;
  location_id: number;
  location: Location;
}

export interface Reservation {
  id: number;
  room_id: number;
  responsible: string;
  start_time: string;   // ISO 8601
  end_time: string;     // ISO 8601
  description?: string;
  coffee: boolean;
  coffee_people_count?: number;
  created_by_user_id: number;
  created_at: string;
  room: Room;
}

export interface ReservationFormData {
  room_id: number;
  responsible: string;
  start_time: string;
  end_time: string;
  description: string;
  coffee: boolean;
  coffee_people_count: number | '';
}
