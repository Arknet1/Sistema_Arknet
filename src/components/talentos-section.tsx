'use client'

import React, { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  FileText,
  GraduationCap,
  Lightbulb,
  Loader2,
  Mail,
  Phone,
  Send,
  Sparkles,
  TrendingUp,
  Upload,
  User,
  X,
} from 'lucide-react'

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const

const containerVariants = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.1,
    },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 24 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: EASE_OUT_EXPO },
  },
}

const INTEREST_AREAS = [
  'Redes e Telecomunicações',
  'Infraestrutura e Cablagem Estruturada',
  'Cibersegurança',
  'Cloud e Sistemas',
  'Suporte Técnico e Helpdesk',
  'Segurança Electrónica e CFTV',
  'Comercial e Gestão de Projectos',
  'Administração e Operações',
  'Outra área',
]

const PILLARS = [
  {
    title: 'Oportunidades',
    description:
      'Apresente as suas competências e descubra como pode contribuir para os nossos projectos.',
    icon: Briefcase,
    accent: 'bg-[#0B1F5B]',
    badge: 'bg-[#0B1F5B]/10 text-[#0B1F5B] border-[#0B1F5B]/20',
  },
  {
    title: 'Desenvolvimento',
    description:
      'Valorizamos a aprendizagem contínua e o crescimento profissional.',
    icon: TrendingUp,
    accent: 'bg-[#E30613]',
    badge: 'bg-[#E30613]/10 text-[#E30613] border-[#E30613]/20',
  },
  {
    title: 'Inovação',
    description:
      'Procuramos pessoas criativas, proactivas e interessadas em desenvolver soluções tecnológicas.',
    icon: Lightbulb,
    accent: 'bg-[#0B1F5B]',
    badge: 'bg-[#0B1F5B]/10 text-[#0B1F5B] border-[#0B1F5B]/20',
  },
]

interface ConfirmationData {
  applicationId: string
  fullName: string
  email: string
  interestArea: string
  cvFileName: string
}

export default function TalentosSection() {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [selectedArea, setSelectedArea] = useState('')
  const [customArea, setCustomArea] = useState('')
  const [academicBackground, setAcademicBackground] = useState('')
  const [presentation, setPresentation] = useState('')
  const [cvFile, setCvFile] = useState<File | null>(null)

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [confirmation, setConfirmation] = useState<ConfirmationData | null>(null)

  const resolvedArea = selectedArea === 'Outra área' ? customArea.trim() : selectedArea

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMessage('')
    const file = event.target.files?.[0] || null
    if (!file) {
      setCvFile(null)
      return
    }

    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
    if (!isPdf) {
      setCvFile(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
      setErrorMessage('Por favor, seleccione um ficheiro de currículo em formato PDF (.pdf).')
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      setCvFile(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
      setErrorMessage('O currículo em PDF não pode ultrapassar 10 MB.')
      return
    }

    setCvFile(file)
  }

  const handleClearFile = () => {
    setCvFile(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setErrorMessage('')

    const cleanName = fullName.trim()
    const cleanEmail = email.trim()
    const cleanPhone = phone.trim()
    const cleanArea = resolvedArea.trim()
    const cleanAcademic = academicBackground.trim()
    const cleanPresentation = presentation.trim()

    if (cleanName.length < 3) {
      setErrorMessage('Indique o seu nome completo (mínimo 3 caracteres).')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMessage('Introduza um endereço de e-mail válido.')
      return
    }
    if (cleanPhone.length < 7) {
      setErrorMessage('Introduza um número de telefone de contacto válido.')
      return
    }
    if (cleanArea.length < 2) {
      setErrorMessage('Seleccione ou indique a sua área de interesse.')
      return
    }
    if (cleanAcademic.length < 2) {
      setErrorMessage('Indique a sua formação académica.')
      return
    }
    if (cleanPresentation.length < 20) {
      setErrorMessage('Escreva uma apresentação pessoal com pelo menos 20 caracteres.')
      return
    }
    if (!cvFile) {
      setErrorMessage('Anexe o seu currículo em formato PDF para enviar a candidatura.')
      return
    }

    setIsSubmitting(true)

    try {
      const payload = new FormData()
      payload.append('fullName', cleanName)
      payload.append('email', cleanEmail)
      payload.append('phone', cleanPhone)
      payload.append('interestArea', cleanArea)
      payload.append('academicBackground', cleanAcademic)
      payload.append('presentation', cleanPresentation)
      payload.append('cv', cvFile)

      const response = await fetch('/api/talentos', {
        method: 'POST',
        body: payload,
      })

      const data = await response.json().catch(() => null)

      if (!response.ok || !data?.success) {
        setErrorMessage(
          data?.message || 'Não foi possível concluir o envio da candidatura. Tente novamente.'
        )
        return
      }

      setConfirmation({
        applicationId: data.applicationId,
        fullName: cleanName,
        email: cleanEmail,
        interestArea: cleanArea,
        cvFileName: cvFile.name,
      })

      setFullName('')
      setEmail('')
      setPhone('')
      setSelectedArea('')
      setCustomArea('')
      setAcademicBackground('')
      setPresentation('')
      handleClearFile()
    } catch {
      setErrorMessage('Erro de ligação ao enviar a candidatura. Verifique a sua internet e tente novamente.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const inputClass =
    'w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-base lg:text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B1F5B] focus:ring-2 focus:ring-[#0B1F5B]/15 outline-none transition'

  return (
    <section
      id="talentos"
      className="scroll-mt-20 py-20 sm:py-24 bg-white text-slate-900 border-t border-slate-200 overflow-x-clip"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Identidade da secção TALENTOS */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, ease: EASE_OUT_EXPO }}
          className="max-w-3xl mb-12 sm:mb-14"
        >
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0B1F5B] text-white text-xs font-extrabold uppercase tracking-[0.18em] mb-4 shadow-xs">
            <Sparkles className="h-3.5 w-3.5 text-[#E30613]" />
            TALENTOS
          </span>

          <h2 className="text-[clamp(1.75rem,4vw,2.75rem)] font-black text-[#0B1F5B] leading-[1.15] tracking-tight">
            O seu talento pode fazer parte do futuro da ARKNET.
          </h2>

          <div className="mt-5 space-y-4 text-sm sm:text-base text-slate-600 leading-relaxed">
            <p>
              Na ARKNET, acreditamos que a inovação começa com pessoas. Valorizamos profissionais com vontade de aprender, espírito de iniciativa e compromisso com a excelência.
            </p>
            <p>
              Estamos atentos a talentos que queiram contribuir para o desenvolvimento tecnológico, fortalecer as nossas equipas e participar em projectos que impulsionam a transformação digital em Angola.
            </p>
          </div>
        </motion.div>

        {/* 3 Pilares */}
        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.15 }}
          variants={containerVariants}
          className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-14 sm:mb-16"
        >
          {PILLARS.map((pillar, idx) => {
            const Icon = pillar.icon
            return (
              <motion.div
                key={pillar.title}
                variants={itemVariants}
                className="relative bg-slate-50 border border-slate-200 rounded-xl p-6 sm:p-7 shadow-2xs hover:shadow-md hover:border-[#0B1F5B]/40 transition-all duration-300 overflow-hidden"
              >
                <div className={`absolute top-0 left-0 right-0 h-1 ${pillar.accent}`} />

                <div className="flex items-center justify-between mb-4">
                  <div className={`p-2.5 rounded-lg border ${pillar.badge}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-[11px] font-mono font-bold text-slate-400 uppercase tracking-wider">
                    0{idx + 1}
                  </span>
                </div>

                <h3 className="text-lg font-extrabold text-[#0B1F5B] mb-2">
                  {pillar.title}
                </h3>

                <p className="text-sm text-slate-600 leading-relaxed">
                  {pillar.description}
                </p>
              </motion.div>
            )
          })}
        </motion.div>

        {/* Bloco de Candidaturas Espontâneas */}
        <div className="grid lg:grid-cols-12 rounded-2xl overflow-hidden border border-slate-200 shadow-lg bg-white">
          {/* Painel Institucional Esquerdo */}
          <div className="lg:col-span-5 bg-[#0B1F5B] text-white p-7 sm:p-10 flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-[#E30613]" />
            <div className="relative z-10">
              <span className="inline-block px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-bold uppercase tracking-widest text-white mb-4">
                TALENTOS ARKNET
              </span>
              <h3 className="text-2xl sm:text-3xl font-black text-white leading-tight">
                Faça parte da nossa equipa.
              </h3>
              <p className="mt-4 text-sm text-slate-200 leading-relaxed">
                Envie a sua candidatura espontânea com os seus dados, apresentação pessoal e currículo em PDF. Todas as candidaturas ficam registadas na nossa base de talentos para avaliação técnica.
              </p>

              <div className="mt-8 space-y-4 border-t border-white/15 pt-6 text-xs sm:text-sm text-slate-100">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-4 w-4 text-[#E30613] shrink-0 mt-0.5" />
                  <span>Candidatura espontânea aberta durante todo o ano.</span>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-4 w-4 text-[#E30613] shrink-0 mt-0.5" />
                  <span>Análise directa pelas equipas técnicas e operacionais em Angola.</span>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-4 w-4 text-[#E30613] shrink-0 mt-0.5" />
                  <span>Confirmação imediata após registo efectivo no sistema.</span>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-white/15 text-xs text-slate-300 relative z-10">
              <p className="font-bold uppercase tracking-wider text-white">Requisitos do anexo</p>
              <p className="mt-1">Formato aceite: PDF (.pdf) até 10 MB.</p>
            </div>
          </div>

          {/* Formulário de Candidatura */}
          <div className="lg:col-span-7 p-6 sm:p-10 bg-white min-w-0">
            {confirmation ? (
              <div className="py-8 sm:py-12 flex flex-col items-start justify-center space-y-5">
                <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
                  <CheckCircle2 className="h-8 w-8" />
                </div>

                <div>
                  <span className="inline-block text-xs font-bold uppercase tracking-wider text-[#0B1F5B] bg-[#0B1F5B]/10 px-3 py-1 rounded-full mb-2">
                    Candidatura Recebida
                  </span>
                  <h4 className="text-2xl font-black text-[#0B1F5B]">
                    Obrigado, {confirmation.fullName}!
                  </h4>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    A sua candidatura espontânea foi recebida e registada com sucesso na ARKNET.
                  </p>
                </div>

                <div className="w-full rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs sm:text-sm text-slate-700 space-y-1.5">
                  <p>
                    <strong className="text-slate-900">Referência:</strong>{' '}
                    <span className="font-mono text-[#0B1F5B] font-bold">{confirmation.applicationId}</span>
                  </p>
                  <p>
                    <strong className="text-slate-900">Área de interesse:</strong> {confirmation.interestArea}
                  </p>
                  <p>
                    <strong className="text-slate-900">E-mail de contacto:</strong> {confirmation.email}
                  </p>
                  <p className="truncate">
                    <strong className="text-slate-900">Currículo PDF:</strong> {confirmation.cvFileName}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setConfirmation(null)}
                  className="min-h-[44px] px-5 py-2.5 rounded-lg border border-[#0B1F5B] text-[#0B1F5B] hover:bg-[#0B1F5B] hover:text-white text-xs font-bold uppercase tracking-wider transition cursor-pointer"
                >
                  Submeter nova candidatura
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div className="border-b border-slate-100 pb-4 mb-2">
                  <h4 className="text-lg font-extrabold text-[#0B1F5B]">
                    Formulário de Candidatura Espontânea
                  </h4>
                  <p className="text-xs text-slate-500 mt-1">
                    Preencha todos os campos obrigatórios abaixo para enviar o seu perfil.
                  </p>
                </div>

                {errorMessage && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-xs sm:text-sm text-rose-800"
                  >
                    <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label htmlFor="talentos-fullName" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Nome completo *
                    </label>
                    <div className="relative">
                      <User className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="talentos-fullName"
                        name="fullName"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Ex.: João Manuel António"
                        className={`${inputClass} pl-10`}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="talentos-email" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      E-mail *
                    </label>
                    <div className="relative">
                      <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="talentos-email"
                        name="email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="nome@exemplo.co.ao"
                        className={`${inputClass} pl-10`}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="talentos-phone" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Telefone *
                    </label>
                    <div className="relative">
                      <Phone className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="talentos-phone"
                        name="phone"
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+244 923 000 000"
                        className={`${inputClass} pl-10`}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="talentos-interestArea" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Área de interesse *
                    </label>
                    <select
                      id="talentos-interestArea"
                      name="interestArea"
                      required
                      value={selectedArea}
                      onChange={(e) => setSelectedArea(e.target.value)}
                      className={inputClass}
                    >
                      <option value="">Seleccione uma área...</option>
                      {INTEREST_AREAS.map((area) => (
                        <option key={area} value={area}>
                          {area}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="talentos-academic" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Formação académica *
                    </label>
                    <div className="relative">
                      <GraduationCap className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="talentos-academic"
                        name="academicBackground"
                        type="text"
                        required
                        value={academicBackground}
                        onChange={(e) => setAcademicBackground(e.target.value)}
                        placeholder="Ex.: Licenciatura em Engenharia Informática"
                        className={`${inputClass} pl-10`}
                      />
                    </div>
                  </div>

                  {selectedArea === 'Outra área' && (
                    <div className="sm:col-span-2">
                      <label htmlFor="talentos-customArea" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                        Especifique a área de interesse *
                      </label>
                      <input
                        id="talentos-customArea"
                        name="customArea"
                        type="text"
                        required
                        value={customArea}
                        onChange={(e) => setCustomArea(e.target.value)}
                        placeholder="Indique a área em que pretende colaborar"
                        className={inputClass}
                      />
                    </div>
                  )}

                  <div className="sm:col-span-2">
                    <label htmlFor="talentos-presentation" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Apresentação pessoal *
                    </label>
                    <textarea
                      id="talentos-presentation"
                      name="presentation"
                      rows={4}
                      required
                      value={presentation}
                      onChange={(e) => setPresentation(e.target.value)}
                      placeholder="Descreva brevemente a sua experiência, competências principais e motivação para integrar a ARKNET..."
                      className="w-full min-h-[110px] rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-base lg:text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B1F5B] focus:ring-2 focus:ring-[#0B1F5B]/15 outline-none transition"
                    />
                    <p className="mt-1 text-[11px] text-slate-400">
                      Mínimo 20 caracteres ({presentation.trim().length}/3000)
                    </p>
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="talentos-cv" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Currículo em PDF *
                    </label>
                    <input
                      ref={fileInputRef}
                      id="talentos-cv"
                      name="cv"
                      type="file"
                      accept="application/pdf,.pdf"
                      onChange={handleFileChange}
                      className="sr-only"
                    />

                    {cvFile ? (
                      <div className="flex items-center justify-between gap-3 rounded-lg border border-[#0B1F5B]/30 bg-[#0B1F5B]/5 px-4 py-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <FileText className="h-5 w-5 text-[#E30613] shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-bold text-[#0B1F5B] truncate">
                              {cvFile.name}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {(cvFile.size / 1024 / 1024).toFixed(2)} MB · Documento PDF
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleClearFile}
                          className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer shrink-0"
                          aria-label="Remover currículo PDF"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <label
                        htmlFor="talentos-cv"
                        className="flex flex-col sm:flex-row items-center justify-center gap-3 rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 hover:border-[#0B1F5B] hover:bg-[#0B1F5B]/5 px-4 py-5 text-center cursor-pointer transition min-h-[72px]"
                      >
                        <Upload className="h-5 w-5 text-[#0B1F5B] shrink-0" />
                        <div className="text-xs sm:text-sm text-slate-600">
                          <span className="font-bold text-[#0B1F5B]">Seleccionar currículo em PDF</span>{' '}
                          <span className="text-slate-500">(máx. 10 MB)</span>
                        </div>
                      </label>
                    )}
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#E30613] hover:bg-[#b80510] disabled:opacity-60 text-white font-extrabold text-xs sm:text-sm uppercase tracking-wider px-6 py-3.5 shadow-md transition cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>A enviar candidatura...</span>
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        <span>Enviar candidatura</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
