'use client'

import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { FaWhatsapp } from 'react-icons/fa6'
import {
  Sparkles,
  Search,
  Phone,
  Mail,
  Trash2,
  Eye,
  X,
  RefreshCw,
  FileText,
  Download,
  GraduationCap,
  Briefcase,
  CheckCircle2,
  Clock,
  UserCheck,
  XCircle,
  ExternalLink,
  Check,
} from 'lucide-react'
import { ApplicationStatus, dataStore } from '@/lib/data-store'
import { useToast } from '@/lib/toast-context'
import { ConfirmModal } from '@/components/admin/confirm-modal'
import { ExportButton } from '@/components/admin/export-button'
import { StatCard } from '@/components/admin/stat-card'
import { exportToCSV } from '@/lib/export-utils'

interface TalentApplicationRecord {
  id: string
  jobId: string | null
  jobTitle: string
  interestArea: string
  academicBackground: string
  presentation: string
  candidateName: string
  name: string
  email: string
  phone: string
  resumeUrl: string | null
  cvFileName?: string
  message: string
  notes?: string
  status: ApplicationStatus
  appliedAt: string
  createdAt: string
  updatedAt: string
}

interface TalentStats {
  total: number
  recebidas: number
  emAnalise: number
  entrevista: number
  aceites: number
  rejeitadas: number
}

const STATUS_META: Record<
  ApplicationStatus,
  { label: string; badgeClass: string }
> = {
  recebida: {
    label: 'Recebida',
    badgeClass: 'bg-rose-100 text-secondary border border-rose-200',
  },
  em_analise: {
    label: 'Em Análise',
    badgeClass: 'bg-amber-100 text-amber-800 border border-amber-200',
  },
  entrevista: {
    label: 'Entrevista',
    badgeClass: 'bg-blue-100 text-primary border border-blue-200',
  },
  aceite: {
    label: 'Aceite',
    badgeClass: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
  },
  rejeitada: {
    label: 'Não Seleccionada',
    badgeClass: 'bg-slate-100 text-slate-600 border border-slate-200',
  },
}

function getAuthHeaders(): Record<string, string> {
  if (typeof window === 'undefined') return {}
  const token = localStorage.getItem('arknet_admin_token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export default function AdminTalentosPage() {
  const { success, error: toastError, info } = useToast()

  const [applications, setApplications] = useState<TalentApplicationRecord[]>([])
  const [stats, setStats] = useState<TalentStats>({
    total: 0,
    recebidas: 0,
    emAnalise: 0,
    entrevista: 0,
    aceites: 0,
    rejeitadas: 0,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)

  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | ApplicationStatus>('all')
  const [areaFilter, setAreaFilter] = useState('all')
  const [recipientEmail, setRecipientEmail] = useState('recrutamento@jmatostecnologias.net')

  // Detail modal state
  const [selectedApp, setSelectedApp] = useState<TalentApplicationRecord | null>(null)
  const [internalNotes, setInternalNotes] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  // Delete modal state
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const fetchApplications = useCallback(async (showFeedback = false) => {
    try {
      const response = await fetch('/api/admin/talentos', {
        cache: 'no-store',
        credentials: 'include',
        headers: getAuthHeaders(),
      })
      const data = await response.json()
      if (!response.ok || !data.success) {
        if (showFeedback) toastError(data.message || 'Erro ao carregar candidaturas.')
        return
      }
      setApplications(data.applications || [])
      if (data.stats) setStats(data.stats)
      if (data.recipientEmail) setRecipientEmail(data.recipientEmail)
      if (showFeedback) info('Lista de Talentos actualizada com o servidor.')
    } catch {
      if (showFeedback) toastError('Não foi possível contactar o servidor.')
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [info, toastError])

  useEffect(() => {
    fetchApplications(false)
  }, [fetchApplications])

  const handleRefresh = () => {
    setIsRefreshing(true)
    fetchApplications(true)
  }

  const allAreas = useMemo(() => {
    const set = new Set(
      applications.map((a) => a.interestArea || a.jobTitle).filter(Boolean)
    )
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt'))
  }, [applications])

  const filteredApplications = useMemo(() => {
    const q = searchTerm.trim().toLowerCase()
    return applications.filter((app) => {
      const matchesStatus = statusFilter === 'all' || app.status === statusFilter
      const areaVal = app.interestArea || app.jobTitle || ''
      const matchesArea = areaFilter === 'all' || areaVal === areaFilter
      const matchesQuery =
        !q ||
        app.name.toLowerCase().includes(q) ||
        app.email.toLowerCase().includes(q) ||
        app.phone.toLowerCase().includes(q) ||
        areaVal.toLowerCase().includes(q) ||
        (app.academicBackground || '').toLowerCase().includes(q) ||
        (app.presentation || '').toLowerCase().includes(q) ||
        app.id.toLowerCase().includes(q)

      return matchesStatus && matchesArea && matchesQuery
    })
  }, [applications, searchTerm, statusFilter, areaFilter])

  const handleOpenDetail = (app: TalentApplicationRecord) => {
    setSelectedApp(app)
    setInternalNotes(app.notes || '')
  }

  const handleUpdateApplication = async (
    id: string,
    payload: { status?: ApplicationStatus; notes?: string },
    feedbackMessage: string
  ) => {
    setIsSaving(true)
    try {
      const response = await fetch(`/api/admin/talentos/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders(),
        },
        credentials: 'include',
        body: JSON.stringify(payload),
      })
      const data = await response.json()
      if (!response.ok || !data.success) {
        toastError(data.message || 'Erro ao actualizar candidatura.')
        return
      }

      if (data.application) {
        setApplications((prev) =>
          prev.map((item) => (item.id === id ? data.application : item))
        )
        if (selectedApp?.id === id) {
          setSelectedApp(data.application)
          setInternalNotes(data.application.notes || '')
        }
      }

      // Recalcular estatísticas e sincronizar dataStore
      await fetchApplications(false)
      dataStore.syncWithServer().catch(() => undefined)
      success(feedbackMessage)
    } catch {
      toastError('Falha ao comunicar com o servidor.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteConfirm = async () => {
    if (!deletingId) return
    setIsDeleting(true)
    try {
      const response = await fetch(`/api/admin/talentos/${deletingId}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
        credentials: 'include',
      })
      const data = await response.json()
      if (!response.ok || !data.success) {
        toastError(data.message || 'Erro ao eliminar candidatura.')
        return
      }

      if (selectedApp?.id === deletingId) setSelectedApp(null)
      setIsDeleteModalOpen(false)
      setDeletingId(null)
      await fetchApplications(false)
      dataStore.syncWithServer().catch(() => undefined)
      success('Candidatura e currículo PDF eliminados com sucesso.')
    } catch {
      toastError('Falha ao eliminar candidatura.')
    } finally {
      setIsDeleting(false)
    }
  }

  const handleExportCSV = () => {
    exportToCSV(filteredApplications, 'ARKNET_Talentos_Candidaturas', [
      { key: 'id', header: 'Referência' },
      { key: 'name', header: 'Nome Completo' },
      { key: 'email', header: 'E-mail' },
      { key: 'phone', header: 'Telefone' },
      { key: 'interestArea', header: 'Área de Interesse' },
      { key: 'academicBackground', header: 'Formação Académica' },
      { key: 'presentation', header: 'Apresentação Pessoal' },
      {
        key: 'status',
        header: 'Estado',
        format: (val) => STATUS_META[val as ApplicationStatus]?.label || val,
      },
      { key: 'resumeUrl', header: 'URL do Currículo PDF' },
      { key: 'notes', header: 'Notas Internas' },
      {
        key: 'appliedAt',
        header: 'Data de Submissão',
        format: (val) => new Date(val).toLocaleString('pt-PT'),
      },
    ])
  }

  const formatWhatsAppHref = (app: TalentApplicationRecord) => {
    const cleanPhone = (app.phone || '').replace(/\D/g, '')
    if (!cleanPhone) return '#'
    const target = cleanPhone.startsWith('244') ? cleanPhone : `244${cleanPhone}`
    const msg = encodeURIComponent(
      `Olá ${app.name}, agradecemos a sua candidatura na secção Talentos da ARKNET (${app.interestArea || app.jobTitle}).`
    )
    return `https://wa.me/${target}?text=${msg}`
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-extrabold text-slate-900">Talentos</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Gestão de candidaturas espontâneas recebidas através da página Empresa (/empresa/#talentos).
          </p>
          <p className="text-[11px] text-slate-600 mt-1.5 inline-flex items-center gap-1.5 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded">
            <Mail className="h-3.5 w-3.5 text-primary shrink-0" />
            <span>
              Encaminhamento automático dos currículos (PDF):{' '}
              <strong className="text-slate-900">{recipientEmail}</strong>
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="min-h-[40px] px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg transition flex items-center gap-2 border border-slate-300 cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin text-primary' : ''}`} />
            <span>{isRefreshing ? 'A actualizar...' : 'Actualizar Talentos'}</span>
          </button>
          <ExportButton onExport={handleExportCSV} label="Exportar Talentos (CSV)" />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total de Candidaturas"
          value={stats.total}
          icon={Briefcase}
          subtitle="Base de Talentos"
        />
        <StatCard
          title="Recebidas (Novas)"
          value={stats.recebidas}
          icon={Clock}
          subtitle="Aguardam triagem"
        />
        <StatCard
          title="Em Análise / Entrevista"
          value={stats.emAnalise + stats.entrevista}
          icon={UserCheck}
          subtitle="Em processo"
        />
        <StatCard
          title="Aceites"
          value={stats.aceites}
          icon={CheckCircle2}
          subtitle="Seleccionados"
        />
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white border border-slate-200 p-4 shadow-xs grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Pesquisar nome, e-mail, área ou formação..."
            className="w-full min-h-[44px] pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-300 text-base lg:text-xs text-slate-900 focus:bg-white focus:border-primary focus:outline-none"
          />
        </div>

        <div>
          <select
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value)}
            className="w-full min-h-[44px] px-3 py-2.5 bg-slate-50 border border-slate-300 text-base lg:text-xs text-slate-700 focus:bg-white focus:border-primary focus:outline-none"
          >
            <option value="all">Todas as Áreas ({applications.length})</option>
            {allAreas.map((area) => (
              <option key={area} value={area}>
                {area}
              </option>
            ))}
          </select>
        </div>

        <div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | ApplicationStatus)}
            className="w-full min-h-[44px] px-3 py-2.5 bg-slate-50 border border-slate-300 text-base lg:text-xs text-slate-700 focus:bg-white focus:border-primary focus:outline-none"
          >
            <option value="all">Todos os Estados</option>
            <option value="recebida">Recebidas ({stats.recebidas})</option>
            <option value="em_analise">Em Análise ({stats.emAnalise})</option>
            <option value="entrevista">Entrevista ({stats.entrevista})</option>
            <option value="aceite">Aceites ({stats.aceites})</option>
            <option value="rejeitada">Não Seleccionadas ({stats.rejeitadas})</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase tracking-wider font-bold text-[11px]">
              <tr>
                <th className="py-3.5 px-6">Candidato</th>
                <th className="py-3.5 px-4">Área &amp; Formação</th>
                <th className="py-3.5 px-4">Contacto</th>
                <th className="py-3.5 px-4">Currículo PDF</th>
                <th className="py-3.5 px-4">Estado</th>
                <th className="py-3.5 px-4">Submissão</th>
                <th className="py-3.5 px-6 text-right">Acções</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    A carregar candidaturas de Talentos...
                  </td>
                </tr>
              ) : filteredApplications.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    <Sparkles className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                    Nenhuma candidatura encontrada para os filtros aplicados.
                  </td>
                </tr>
              ) : (
                filteredApplications.map((app) => {
                  const statusInfo = STATUS_META[app.status] || STATUS_META.recebida
                  return (
                    <tr key={app.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-4 px-6">
                        <p className="font-bold text-slate-900">{app.name}</p>
                        <span className="text-[10px] font-mono text-slate-400">
                          {app.id}
                        </span>
                      </td>

                      <td className="py-4 px-4 max-w-[260px]">
                        <span className="inline-block font-bold text-primary bg-primary/10 px-2.5 py-0.5 rounded-md text-[11px]">
                          {app.interestArea || app.jobTitle}
                        </span>
                        {app.academicBackground && (
                          <p className="text-[11px] text-slate-500 mt-1 truncate" title={app.academicBackground}>
                            {app.academicBackground}
                          </p>
                        )}
                      </td>

                      <td className="py-4 px-4 space-y-1">
                        <p className="font-mono text-slate-700 flex items-center gap-1.5">
                          <Mail className="h-3 w-3 text-slate-400 shrink-0" />
                          <span className="truncate max-w-[180px]">{app.email}</span>
                        </p>
                        <p className="font-mono text-slate-600 flex items-center gap-1.5">
                          <Phone className="h-3 w-3 text-slate-400 shrink-0" />
                          <span>{app.phone || '—'}</span>
                        </p>
                      </td>

                      <td className="py-4 px-4">
                        {app.resumeUrl ? (
                          <a
                            href={app.resumeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-primary hover:text-white text-slate-700 font-bold text-[11px] transition border border-slate-200"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            <span>Abrir PDF</span>
                          </a>
                        ) : (
                          <span className="text-slate-400">Sem anexo</span>
                        )}
                      </td>

                      <td className="py-4 px-4">
                        <span className={`px-2.5 py-1 text-[10px] font-extrabold uppercase rounded-full ${statusInfo.badgeClass}`}>
                          {statusInfo.label}
                        </span>
                      </td>

                      <td className="py-4 px-4 text-slate-500 font-mono whitespace-nowrap">
                        {new Date(app.appliedAt).toLocaleDateString('pt-PT', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                        })}
                      </td>

                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(app)}
                            className="p-2 text-primary hover:bg-primary/10 rounded transition cursor-pointer"
                            title="Ver detalhes e avaliar"
                            aria-label={`Ver detalhes de ${app.name}`}
                          >
                            <Eye className="h-4 w-4" />
                          </button>

                          {app.phone && (
                            <a
                              href={formatWhatsAppHref(app)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-2 text-emerald-600 hover:bg-emerald-50 rounded transition"
                              title="Contactar via WhatsApp"
                            >
                              <FaWhatsapp className="h-4 w-4" />
                            </a>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setDeletingId(app.id)
                              setIsDeleteModalOpen(true)
                            }}
                            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition cursor-pointer"
                            title="Eliminar candidatura"
                            aria-label={`Eliminar candidatura de ${app.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal de Detalhe da Candidatura */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 w-full max-w-2xl shadow-2xl overflow-hidden my-8 rounded-xl">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Talentos · Detalhe da Candidatura
                </span>
                <h2 className="text-base font-bold text-white truncate">
                  {selectedApp.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded cursor-pointer"
                aria-label="Fechar detalhes"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 text-xs max-h-[82vh] overflow-y-auto">
              {/* Info Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 border border-slate-200 rounded-lg">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block mb-0.5">
                    Referência &amp; Área de Interesse
                  </span>
                  <p className="font-bold text-primary text-sm">
                    {selectedApp.interestArea || selectedApp.jobTitle}
                  </p>
                  <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                    {selectedApp.id}
                  </p>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block mb-0.5">
                    Formação Académica
                  </span>
                  <p className="font-semibold text-slate-800 flex items-start gap-1.5">
                    <GraduationCap className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                    <span>{selectedApp.academicBackground || 'Não especificada'}</span>
                  </p>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block mb-0.5">
                    E-mail
                  </span>
                  <a
                    href={`mailto:${selectedApp.email}`}
                    className="font-mono text-slate-800 hover:text-primary underline break-all"
                  >
                    {selectedApp.email}
                  </a>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block mb-0.5">
                    Telefone &amp; Data
                  </span>
                  <p className="font-mono font-semibold text-slate-800">
                    {selectedApp.phone || '—'}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Recebida em {new Date(selectedApp.appliedAt).toLocaleString('pt-PT')}
                  </p>
                </div>
              </div>

              {/* Apresentação Pessoal */}
              <div>
                <h3 className="font-bold text-slate-700 uppercase tracking-wider mb-1.5 text-[11px]">
                  Apresentação Pessoal
                </h3>
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {selectedApp.presentation || selectedApp.message}
                </div>
              </div>

              {/* Currículo PDF */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-lg border border-slate-200 bg-white">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2.5 rounded-lg bg-primary/10 text-primary">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 truncate">
                      {selectedApp.cvFileName || 'Currículo em PDF'}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Documento anexado pelo candidato
                    </p>
                  </div>
                </div>

                {selectedApp.resumeUrl && (
                  <div className="flex items-center gap-2">
                    <a
                      href={selectedApp.resumeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2 rounded-lg bg-primary hover:bg-primary/90 text-white font-bold text-xs inline-flex items-center gap-1.5 transition"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Visualizar PDF</span>
                    </a>
                    <a
                      href={selectedApp.resumeUrl}
                      download={selectedApp.cvFileName || 'curriculo.pdf'}
                      className="px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs inline-flex items-center gap-1.5 border border-slate-300 transition"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Descarregar</span>
                    </a>
                  </div>
                )}
              </div>

              {/* Alterar Estado */}
              <div>
                <h3 className="font-bold text-slate-700 uppercase tracking-wider mb-2 text-[11px]">
                  Estado da Avaliação
                </h3>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(STATUS_META) as ApplicationStatus[]).map((statusKey) => {
                    const active = selectedApp.status === statusKey
                    return (
                      <button
                        key={statusKey}
                        type="button"
                        disabled={isSaving}
                        onClick={() =>
                          handleUpdateApplication(
                            selectedApp.id,
                            { status: statusKey, notes: internalNotes },
                            `Estado alterado para "${STATUS_META[statusKey].label}".`
                          )
                        }
                        className={`px-3 py-2 rounded-lg font-bold border text-xs transition flex items-center gap-1.5 cursor-pointer ${
                          active
                            ? 'bg-primary text-white border-primary shadow-sm'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {statusKey === 'rejeitada' ? (
                          <XCircle className="h-3.5 w-3.5" />
                        ) : (
                          <Check className="h-3.5 w-3.5" />
                        )}
                        <span>{STATUS_META[statusKey].label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Notas Internas */}
              <div>
                <h3 className="font-bold text-slate-700 uppercase tracking-wider mb-1.5 text-[11px]">
                  Notas Internas de Avaliação
                </h3>
                <textarea
                  rows={3}
                  value={internalNotes}
                  onChange={(e) => setInternalNotes(e.target.value)}
                  placeholder="Registe observações da entrevista técnica, disponibilidade ou parecer da equipa..."
                  className="w-full p-3 bg-slate-50 border border-slate-300 rounded-lg text-base lg:text-xs focus:bg-white focus:border-primary focus:outline-none"
                />
                <div className="flex justify-end mt-2">
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() =>
                      handleUpdateApplication(
                        selectedApp.id,
                        { notes: internalNotes },
                        'Notas internas guardadas com sucesso.'
                      )
                    }
                    className="px-4 py-2 bg-slate-900 hover:bg-primary text-white font-bold rounded-lg transition cursor-pointer"
                  >
                    {isSaving ? 'A guardar...' : 'Guardar Notas'}
                  </button>
                </div>
              </div>

              {/* Rodapé com Contactos Directos */}
              <div className="pt-4 border-t border-slate-200 flex flex-wrap justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                  {selectedApp.phone && (
                    <a
                      href={formatWhatsAppHref(selectedApp)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg flex items-center gap-1.5 transition"
                    >
                      <FaWhatsapp className="h-4 w-4" />
                      <span>Contactar via WhatsApp</span>
                    </a>
                  )}
                  <a
                    href={`mailto:${selectedApp.email}?subject=${encodeURIComponent(
                      `ARKNET Talentos — Contacto sobre a sua candidatura (${selectedApp.interestArea || selectedApp.jobTitle})`
                    )}`}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-lg flex items-center gap-1.5 border border-slate-300 transition"
                  >
                    <Mail className="h-4 w-4" />
                    <span>Enviar E-mail</span>
                  </a>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedApp(null)}
                  className="px-4 py-2 border border-slate-300 text-slate-600 hover:bg-slate-100 font-bold rounded-lg transition cursor-pointer"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Eliminar */}
      <ConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false)
          setDeletingId(null)
        }}
        onConfirm={handleDeleteConfirm}
        title="Eliminar Candidatura?"
        message="Esta acção irá eliminar permanentemente a candidatura e o respectivo ficheiro PDF do servidor."
        confirmText="Eliminar"
        isLoading={isDeleting}
        variant="danger"
      />
    </div>
  )
}
