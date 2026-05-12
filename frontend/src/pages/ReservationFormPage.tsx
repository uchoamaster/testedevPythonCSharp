import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  getLocations,
  getRooms,
  getReservation,
  createReservation,
  updateReservation,
  setAuthToken,
} from '../api/reservationsApi'
import type { Location, ReservationFormData, Room } from '../types'

/** Converte um Date/ISO string para o formato aceito pelo input datetime-local */
function toDatetimeLocal(iso: string): string {
  const d = new Date(iso)
  // Ajusta para horário local e formata como YYYY-MM-DDTHH:mm
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const EMPTY_FORM: ReservationFormData = {
  room_id: 0,
  responsible: '',
  start_time: '',
  end_time: '',
  description: '',
  coffee: false,
  coffee_people_count: '',
}

/**
 * Formulário de Cadastro e Edição de Reserva.
 *
 * - Modo Criação: rota /reservations/new
 * - Modo Edição:  rota /reservations/:id/edit  (pré-preenche os campos)
 * - Seleção de Local → filtra as salas disponíveis (dropdown em cascata)
 * - Valida conflito de horário (retorna 409 do servidor)
 */
export function ReservationFormPage() {
  const { id } = useParams<{ id: string }>()
  const isEditing = !!id
  const navigate = useNavigate()
  const { tokens } = useAuth()

  const [form, setForm] = useState<ReservationFormData>(EMPTY_FORM)
  const [selectedLocationId, setSelectedLocationId] = useState<number>(0)

  const [locations, setLocations] = useState<Location[]>([])
  const [rooms, setRooms] = useState<Room[]>([])

  const [loading, setLoading] = useState(false)
  const [fetchingData, setFetchingData] = useState(true)
  const [error, setError] = useState('')

  // Configura o token antes de qualquer chamada
  useEffect(() => {
    if (tokens) setAuthToken(tokens.accessToken)
  }, [tokens])

  // Carrega locais e, se for edição, a reserva existente
  useEffect(() => {
    const init = async () => {
      setFetchingData(true)
      try {
        const locs = await getLocations()
        setLocations(locs)

        if (isEditing && id) {
          const reservation = await getReservation(Number(id))
          const locId = reservation.room.location_id

          // Carrega salas do local da reserva existente
          const roomsForLoc = await getRooms(locId)
          setRooms(roomsForLoc)
          setSelectedLocationId(locId)

          setForm({
            room_id: reservation.room_id,
            responsible: reservation.responsible,
            start_time: toDatetimeLocal(reservation.start_time),
            end_time: toDatetimeLocal(reservation.end_time),
            description: reservation.description ?? '',
            coffee: reservation.coffee,
            coffee_people_count: reservation.coffee_people_count ?? '',
          })
        }
      } catch {
        setError('Erro ao carregar dados do formulário.')
      } finally {
        setFetchingData(false)
      }
    }
    void init()
  }, [id, isEditing])

  // Quando o local muda, busca as salas daquele local
  const handleLocationChange = async (locId: number) => {
    setSelectedLocationId(locId)
    setForm((prev) => ({ ...prev, room_id: 0 }))
    if (locId) {
      try {
        const roomsForLoc = await getRooms(locId)
        setRooms(roomsForLoc)
      } catch {
        setError('Erro ao carregar salas.')
      }
    } else {
      setRooms([])
    }
  }

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => {
    const { name, value, type } = e.target
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked
      setForm((prev) => ({
        ...prev,
        [name]: checked,
        // Limpa a qt. pessoas se o café for desmarcado
        ...(name === 'coffee' && !checked ? { coffee_people_count: '' } : {}),
      }))
    } else {
      setForm((prev) => ({ ...prev, [name]: value }))
    }
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')

    if (!form.room_id) {
      setError('Selecione uma sala.')
      return
    }
    if (!form.start_time || !form.end_time) {
      setError('Preencha data e hora de início e fim.')
      return
    }
    if (new Date(form.end_time) <= new Date(form.start_time)) {
      setError('A data/hora de fim deve ser posterior à de início.')
      return
    }
    if (form.coffee && (!form.coffee_people_count || Number(form.coffee_people_count) < 1)) {
      setError('Informe a quantidade de pessoas quando café estiver marcado.')
      return
    }

    setLoading(true)
    try {
      const payload: ReservationFormData = {
        ...form,
        coffee_people_count: form.coffee && form.coffee_people_count !== '' ? Number(form.coffee_people_count) : '',
      }

      if (isEditing && id) {
        await updateReservation(Number(id), payload)
      } else {
        await createReservation(payload)
      }
      navigate('/reservations')
    } catch (err: unknown) {
      const axiosError = err as { response?: { data?: { detail?: string } } }
      setError(axiosError.response?.data?.detail ?? 'Erro ao salvar reserva.')
    } finally {
      setLoading(false)
    }
  }

  if (fetchingData) {
    return (
      <div className="text-center py-16 text-gray-400">Carregando formulário...</div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-6 flex items-center gap-3">
        <button
          onClick={() => navigate('/reservations')}
          className="text-gray-400 hover:text-gray-600 text-xl leading-none"
          aria-label="Voltar"
        >
          ←
        </button>
        <h1 className="text-2xl font-bold text-gray-800">
          {isEditing ? 'Editar Reserva' : 'Nova Reserva'}
        </h1>
      </div>

      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded text-sm">
          {error}
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="bg-white rounded-xl shadow p-6 space-y-5">
        {/* Local / Filial */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Local / Filial <span className="text-red-500">*</span>
          </label>
          <select
            value={selectedLocationId}
            onChange={(e) => void handleLocationChange(Number(e.target.value))}
            required
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
          >
            <option value={0}>Selecione um local...</option>
            {locations.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.name}
              </option>
            ))}
          </select>
        </div>

        {/* Sala */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Sala <span className="text-red-500">*</span>
          </label>
          <select
            name="room_id"
            value={form.room_id}
            onChange={handleChange}
            required
            disabled={!selectedLocationId}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400 disabled:bg-gray-100"
          >
            <option value={0}>
              {selectedLocationId ? 'Selecione uma sala...' : 'Primeiro selecione um local'}
            </option>
            {rooms.map((room) => (
              <option key={room.id} value={room.id}>
                {room.name}
                {room.capacity ? ` (cap. ${room.capacity})` : ''}
              </option>
            ))}
          </select>
        </div>

        {/* Responsável */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Responsável <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            name="responsible"
            value={form.responsible}
            onChange={handleChange}
            required
            placeholder="Nome do responsável pela reserva"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
          />
        </div>

        {/* Data/Hora Início e Fim */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Data e Hora de Início <span className="text-red-500">*</span>
            </label>
            <input
              type="datetime-local"
              name="start_time"
              value={form.start_time}
              onChange={handleChange}
              required
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Data e Hora de Fim <span className="text-red-500">*</span>
            </label>
            <input
              type="datetime-local"
              name="end_time"
              value={form.end_time}
              onChange={handleChange}
              required
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
            />
          </div>
        </div>

        {/* Café */}
        <div className="flex items-center gap-3">
          <input
            type="checkbox"
            id="coffee"
            name="coffee"
            checked={form.coffee}
            onChange={handleChange}
            className="rounded border-gray-300 text-yellow-500 focus:ring-yellow-400 w-4 h-4"
          />
          <label htmlFor="coffee" className="text-sm font-medium text-gray-700">
            Solicitar café
          </label>
        </div>

        {/* Quantidade de pessoas (somente se café marcado) */}
        {form.coffee && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Quantidade de Pessoas (café) <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              name="coffee_people_count"
              value={form.coffee_people_count}
              onChange={handleChange}
              required
              min={1}
              placeholder="Ex: 10"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400"
            />
          </div>
        )}

        {/* Descrição */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Descrição</label>
          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            rows={3}
            placeholder="Pauta da reunião, observações..."
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400 resize-none"
          />
        </div>

        {/* Botões */}
        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/reservations')}
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm hover:bg-gray-100 transition-colors"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2 bg-yellow-400 hover:bg-yellow-500 disabled:opacity-60 text-yellow-900 font-semibold rounded-lg text-sm transition-colors"
          >
            {loading ? 'Salvando...' : isEditing ? 'Salvar Alterações' : 'Criar Reserva'}
          </button>
        </div>
      </form>
    </div>
  )
}
