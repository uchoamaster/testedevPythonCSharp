import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  getReservations,
  deleteReservation,
  bulkDeleteReservations,
  setAuthToken,
} from '../api/reservationsApi'
import { ConfirmModal } from '../components/ConfirmModal'
import type { Reservation } from '../types'

/** Formata uma string ISO 8601 para dd/mm/yyyy HH:mm (horário local). */
function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/**
 * Página principal — Listagem de Reservas.
 *
 * Funcionalidades:
 * - Lista todas as reservas com colunas principais (sem café / qt. pessoas)
 * - Botões de Editar e Excluir por linha
 * - Modal de confirmação antes de excluir
 * - (Bônus) Checkbox por linha e exclusão em lote
 */
export function ReservationsPage() {
  const { tokens } = useAuth()
  const navigate = useNavigate()

  const [reservations, setReservations] = useState<Reservation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Estado do modal de exclusão individual
  const [deleteTarget, setDeleteTarget] = useState<Reservation | null>(null)

  // Estado da exclusão em lote
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [bulkConfirmOpen, setBulkConfirmOpen] = useState(false)

  // Sincroniza o token antes das chamadas
  useEffect(() => {
    if (tokens) setAuthToken(tokens.accessToken)
  }, [tokens])

  const fetchReservations = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await getReservations()
      setReservations(data)
    } catch {
      setError('Erro ao carregar reservas. Verifique a conexão com o servidor.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchReservations()
  }, [fetchReservations])

  // ---- Exclusão individual ----

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return
    try {
      await deleteReservation(deleteTarget.id)
      setDeleteTarget(null)
      void fetchReservations()
    } catch {
      setError('Erro ao excluir reserva.')
    }
  }

  // ---- Seleção (bônus) ----

  const toggleSelect = (id: number) => {
    setSelected((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const toggleSelectAll = () => {
    if (selected.size === reservations.length) {
      setSelected(new Set())
    } else {
      setSelected(new Set(reservations.map((r) => r.id)))
    }
  }

  const handleBulkDeleteConfirm = async () => {
    try {
      await bulkDeleteReservations(Array.from(selected))
      setSelected(new Set())
      setBulkConfirmOpen(false)
      void fetchReservations()
    } catch {
      setError('Erro ao excluir reservas selecionadas.')
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Cabeçalho da página */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Reservas de Salas</h1>
        <div className="flex gap-2">
          {/* Botão de exclusão em lote (bônus) */}
          {selected.size > 0 && (
            <button
              onClick={() => setBulkConfirmOpen(true)}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
            >
              Excluir selecionados ({selected.size})
            </button>
          )}
          <button
            onClick={() => navigate('/reservations/new')}
            className="bg-yellow-400 hover:bg-yellow-500 text-yellow-900 font-semibold px-4 py-2 rounded-lg text-sm transition-colors"
          >
            + Nova Reserva
          </button>
        </div>
      </div>

      {/* Mensagem de erro */}
      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded text-sm">
          {error}
        </div>
      )}

      {/* Estado de carregamento */}
      {loading ? (
        <div className="text-center py-16 text-gray-400">Carregando reservas...</div>
      ) : reservations.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          Nenhuma reserva cadastrada.
          <br />
          <button
            onClick={() => navigate('/reservations/new')}
            className="mt-3 text-yellow-600 hover:underline text-sm"
          >
            Criar primeira reserva
          </button>
        </div>
      ) : (
        /* Tabela de reservas */
        <div className="bg-white rounded-xl shadow overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50">
              <tr>
                {/* Checkbox "selecionar todos" */}
                <th className="px-4 py-3 w-10">
                  <input
                    type="checkbox"
                    checked={selected.size === reservations.length && reservations.length > 0}
                    onChange={toggleSelectAll}
                    className="rounded border-gray-300 text-yellow-500 focus:ring-yellow-400"
                  />
                </th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600">Local</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600">Sala</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600">Responsável</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600">Início</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600">Fim</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600">Descrição</th>
                <th className="px-4 py-3 text-right font-semibold text-gray-600">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {reservations.map((r) => (
                <tr
                  key={r.id}
                  className={`hover:bg-yellow-50 transition-colors ${
                    selected.has(r.id) ? 'bg-yellow-50' : ''
                  }`}
                >
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={selected.has(r.id)}
                      onChange={() => toggleSelect(r.id)}
                      className="rounded border-gray-300 text-yellow-500 focus:ring-yellow-400"
                    />
                  </td>
                  <td className="px-4 py-3 text-gray-700">{r.room.location.name}</td>
                  <td className="px-4 py-3 font-medium text-gray-800">{r.room.name}</td>
                  <td className="px-4 py-3 text-gray-700">{r.responsible}</td>
                  <td className="px-4 py-3 text-gray-700 whitespace-nowrap">{formatDate(r.start_time)}</td>
                  <td className="px-4 py-3 text-gray-700 whitespace-nowrap">{formatDate(r.end_time)}</td>
                  <td className="px-4 py-3 text-gray-500 max-w-xs truncate">
                    {r.description || '—'}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      onClick={() => navigate(`/reservations/${r.id}/edit`)}
                      className="text-blue-600 hover:text-blue-800 font-medium mr-3 text-xs"
                    >
                      Editar
                    </button>
                    <button
                      onClick={() => setDeleteTarget(r)}
                      className="text-red-600 hover:text-red-800 font-medium text-xs"
                    >
                      Excluir
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal exclusão individual */}
      <ConfirmModal
        isOpen={!!deleteTarget}
        title="Excluir Reserva"
        message={
          deleteTarget
            ? `Deseja realmente excluir a reserva da sala "${deleteTarget.room.name}" com "${deleteTarget.responsible}"? Esta ação não pode ser desfeita.`
            : ''
        }
        confirmLabel="Excluir"
        onConfirm={() => void handleDeleteConfirm()}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Modal exclusão em lote */}
      <ConfirmModal
        isOpen={bulkConfirmOpen}
        title="Excluir Reservas Selecionadas"
        message={`Deseja excluir ${selected.size} reserva(s) selecionada(s)? Esta ação não pode ser desfeita.`}
        confirmLabel={`Excluir ${selected.size} reserva(s)`}
        onConfirm={() => void handleBulkDeleteConfirm()}
        onCancel={() => setBulkConfirmOpen(false)}
      />
    </div>
  )
}
