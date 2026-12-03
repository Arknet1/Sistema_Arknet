'use client'

import React, { useState, useEffect, Suspense } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import Image from 'next/image'
import {
  User,
  UserCheck,
  Lock,
  ArrowRight,
  Eye,
  EyeOff,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  ShieldAlert,
  Send,
  Building2,
  RefreshCw,
  Check,
} from 'lucide-react'
import arknetLogo from '@/assets/icon18.png'
import { useAuth } from '@/lib/auth-context'
import { useCustomerAuth } from '@/lib/customer-auth-context'
import { validatePasswordStrength } from '@/lib/security-utils'

function UnifiedLoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirectUrl = searchParams.get('redirect')
  const initialTab =
    searchParams.get('tab') === 'registo'
      ? 'registo'
      : searchParams.get('tab') === 'recuperar'
        ? 'recuperar'
        : 'login'

  const { login: adminLogin, logout: adminLogout, user: adminUser } = useAuth()
  const {
    login: customerLogin,
    logout: customerLogout,
    register: customerRegister,
    customer,
    sendRecoveryCode,
    verifyRecoveryCode,
    resetPasswordWithCode,
    isLocked,
    lockCountdown,
  } = useCustomerAuth()

  const [activeTab, setActiveTab] = useState<'login' | 'registo' | 'recuperar'>(initialTab)

  // Login Form State
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [showLoginPassword, setShowLoginPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)

  // Register Form State
  const [regData, setRegData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    company: '',
    nif: '',
    city: 'Luanda',
    address: '',
    acceptTerms: true,
  })
  const [showRegPassword, setShowRegPassword] = useState(false)

  // Recovery Form State (Passo 1: Email, Passo 2: Código, Passo 3: Nova Palavra-passe)
  const [recoveryEmail, setRecoveryEmail] = useState('')
  const [recoveryCode, setRecoveryCode] = useState('')
  const [recoveryNewPassword, setRecoveryNewPassword] = useState('')
  const [recoveryConfirmPassword, setRecoveryConfirmPassword] = useState('')
  const [showRecoveryPassword, setShowRecoveryPassword] = useState(false)
  const [showRecoveryConfirmPassword, setShowRecoveryConfirmPassword] = useState(false)
  const [recoveryStep, setRecoveryStep] = useState<1 | 2 | 3>(1)
  const [recoveryPreviewUrl, setRecoveryPreviewUrl] = useState<string | null>(null)
  const [resendCooldown, setResendCooldown] = useState(0)
  const [isSendingRecovery, setIsSendingRecovery] = useState(false)
  const [isValidatingCode, setIsValidatingCode] = useState(false)
  const [isResettingPassword, setIsResettingPassword] = useState(false)

  // Feedback Messages
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  // Suporte a links diretos vindos do email de recuperação (?tab=recuperar&email=...&code=...)
  useEffect(() => {
    const tabParam = searchParams.get('tab')
    const emailParam = searchParams.get('email')
    const codeParam = searchParams.get('code')

    if (tabParam === 'recuperar' || emailParam || codeParam) {
      if (emailParam) setRecoveryEmail(emailParam)
      if (codeParam) {
        setRecoveryCode(codeParam)
        setRecoveryStep(2)
      }
      if (tabParam === 'recuperar') setActiveTab('recuperar')
    }
  }, [searchParams])

  // Timer para reenvio de código
  useEffect(() => {
    if (resendCooldown <= 0) return
    const interval = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(interval)
  }, [resendCooldown])

  // Cálculo da força da palavra-passe para o registo
  const getPasswordStrength = (pwd: string) => {
    let score = 0
    if (pwd.length >= 6) score += 25
    if (pwd.length >= 8) score += 25
    if (/[A-Z]/.test(pwd)) score += 25
    if (/[0-9]/.test(pwd) || /[^A-Za-z0-9]/.test(pwd)) score += 25
    return score
  }

  const pwdStrength = getPasswordStrength(regData.password)
  const getStrengthLabel = (score: number) => {
    if (score <= 25) return { label: 'Fraca', color: 'bg-rose-500', text: 'text-rose-600' }
    if (score <= 50) return { label: 'Média', color: 'bg-amber-500', text: 'text-amber-600' }
    if (score <= 75) return { label: 'Boa', color: 'bg-blue-500', text: 'text-blue-600' }
    return { label: 'Excelente', color: 'bg-emerald-500', text: 'text-emerald-600' }
  }

  // Validações dinâmicas para a nova palavra-passe de recuperação
  const recHasMinLength = recoveryNewPassword.length >= 8
  const recHasUpper = /[A-Z]/.test(recoveryNewPassword)
  const recHasLower = /[a-z]/.test(recoveryNewPassword)
  const recHasNumber = /[0-9]/.test(recoveryNewPassword)
  const recHasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?]/.test(recoveryNewPassword)
  const recPasswordsMatch = recoveryNewPassword.length > 0 && recoveryNewPassword === recoveryConfirmPassword
  const adminDestination = '/admin'

  const getRecoveryStrength = () => {
    let score = 0
    if (recHasMinLength) score += 20
    if (recHasUpper) score += 20
    if (recHasLower) score += 20
    if (recHasNumber) score += 20
    if (recHasSpecial) score += 20
    return score
  }

  // --- SUBMISSÃO ÚNICA DE LOGIN (Admin ou Cliente) ---
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage('')
    setSuccessMessage('')
    setIsLoading(true)

    const cleanEmail = loginEmail.trim().toLowerCase()

    try {
      // 1. Verificar se é uma conta de Administrador / Editor
      const isAdminAccount =
        cleanEmail.endsWith('@arknet.ao') ||
        cleanEmail.endsWith('@arknet.co.ao') ||
        cleanEmail === 'arknet133@gmail.com'

      if (isAdminAccount) {
        const adminRes = await adminLogin(cleanEmail, loginPassword)
        if (adminRes.success) {
          const destination = redirectUrl?.startsWith('/admin') ? redirectUrl : '/admin'

          setTimeout(() => {
            router.push(destination)
          }, 400)
          return
        } else {
          setErrorMessage(adminRes.message)
          setIsLoading(false)
          return
        }
      }

      // 2. Tentar autenticar como Conta de Cliente
      const clientRes = await customerLogin(cleanEmail, loginPassword, rememberMe)
      if (clientRes.success) {
        setTimeout(() => {
          router.push(redirectUrl || '/cliente/perfil')
        }, 400)
        return
      }

      // 3. Fallback: Se falhou como cliente, tentar também como Admin (suporte a qualquer email de admin)
      const adminFallbackRes = await adminLogin(cleanEmail, loginPassword)
      if (adminFallbackRes.success) {
        const destination = redirectUrl?.startsWith('/admin') ? redirectUrl : '/admin'
        setTimeout(() => {
          router.push(destination)
        }, 400)
        return
      }

      setErrorMessage(clientRes.message || adminFallbackRes.message || 'Email ou palavra-passe inválidos.')
    } catch (err) {
      setErrorMessage('Ocorreu um erro ao processar as suas credenciais. Tente novamente.')
    } finally {
      setIsLoading(false)
    }
  }

  // --- REGISTO DE NOVO CLIENTE ---
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage('')
    setSuccessMessage('')

    const validation = validatePasswordStrength(regData.password)
    if (!validation.isValid) {
      setErrorMessage(validation.errors.join(' '))
      return
    }

    if (regData.password !== regData.confirmPassword) {
      setErrorMessage('As palavras-passe não coincidem.')
      return
    }

    if (!regData.acceptTerms) {
      setErrorMessage('Deve aceitar os Termos de Serviço da ARKNET para prosseguir.')
      return
    }

    setIsLoading(true)

    try {
      const res = await customerRegister({
        name: regData.name,
        email: regData.email,
        password: regData.password,
        phone: regData.phone,
        company: regData.company,
        nif: regData.nif,
        city: regData.city,
        address: regData.address,
      })

      if (res.success) {
        setSuccessMessage('Conta de cliente criada com sucesso! A entrar no seu perfil...')
        setTimeout(() => router.push('/cliente/perfil'), 500)
      } else {
        setErrorMessage(res.message)
      }
    } catch (err) {
      setErrorMessage('Erro ao criar conta de cliente.')
    } finally {
      setIsLoading(false)
    }
  }

  // --- RECUPERAÇÃO DA PALAVRA-PASSE ---
  const handleSendRecoveryCode = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage('')
    setSuccessMessage('')
    setRecoveryPreviewUrl(null)

    const cleanEmail = recoveryEmail.trim().toLowerCase()
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMessage('Por favor, introduza um endereço de email válido.')
      return
    }

    setIsSendingRecovery(true)

    try {
      const res = await sendRecoveryCode(cleanEmail)
      if (res.success) {
        setSuccessMessage(res.message)
        setRecoveryPreviewUrl(typeof res.previewUrl === 'string' ? res.previewUrl : null)
        setRecoveryStep(2)
        setResendCooldown(60)
      } else {
        setErrorMessage(res.message || 'Não foi possível enviar o código de verificação.')
      }
    } catch (err) {
      setErrorMessage('Ocorreu um erro ao comunicar com o servidor. Tente novamente.')
    } finally {
      setIsSendingRecovery(false)
    }
  }

  const handleResendCode = async () => {
    if (resendCooldown > 0 || isSendingRecovery) return
    setErrorMessage('')
    setSuccessMessage('')
    setIsSendingRecovery(true)

    const cleanEmail = recoveryEmail.trim().toLowerCase()
    try {
      const res = await sendRecoveryCode(cleanEmail)
      if (res.success) {
        setSuccessMessage('Novo código de verificação enviado! Verifique a sua caixa de entrada.')
        if (typeof res.previewUrl === 'string') setRecoveryPreviewUrl(res.previewUrl)
        setResendCooldown(60)
      } else {
        setErrorMessage(res.message || 'Não foi possível reenviar o código.')
      }
    } catch {
      setErrorMessage('Erro ao reenviar o código de verificação.')
    } finally {
      setIsSendingRecovery(false)
    }
  }

  const handleVerifyCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage('')
    setSuccessMessage('')

    const cleanEmail = recoveryEmail.trim().toLowerCase()
    const cleanCode = recoveryCode.replace(/\D/g, '').trim()

    if (!cleanEmail) {
      setErrorMessage('Por favor, introduza o seu endereço de email.')
      setRecoveryStep(1)
      return
    }

    if (cleanCode.length !== 6) {
      setErrorMessage('Por favor, introduza o código de verificação completo de 6 dígitos.')
      return
    }

    setIsValidatingCode(true)

    try {
      const res = await verifyRecoveryCode(cleanEmail, cleanCode)
      if (res.success) {
        setSuccessMessage('✓ Código validado com sucesso! Defina a sua nova palavra-passe.')
        setRecoveryStep(3)
      } else {
        setErrorMessage(res.message || 'Código de verificação incorreto ou expirado.')
      }
    } catch {
      setErrorMessage('Erro ao comunicar com o servidor. Tente novamente.')
    } finally {
      setIsValidatingCode(false)
    }
  }

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage('')
    setSuccessMessage('')

    const cleanCode = recoveryCode.replace(/\D/g, '').trim()
    if (cleanCode.length !== 6) {
      setErrorMessage('Código de verificação não encontrado. Volte ao passo anterior.')
      setRecoveryStep(2)
      return
    }

    if (recoveryNewPassword.length < 8) {
      setErrorMessage('A nova palavra-passe deve conter pelo menos 8 caracteres.')
      return
    }

    if (
      !/[A-Z]/.test(recoveryNewPassword) ||
      !/[a-z]/.test(recoveryNewPassword) ||
      !/[0-9]/.test(recoveryNewPassword) ||
      !/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?]/.test(recoveryNewPassword)
    ) {
      setErrorMessage('A palavra-passe deve incluir maiúscula, minúscula, número e caractere especial.')
      return
    }

    if (recoveryNewPassword !== recoveryConfirmPassword) {
      setErrorMessage('A confirmação da palavra-passe não coincide.')
      return
    }

    setIsResettingPassword(true)

    try {
      const res = await resetPasswordWithCode(recoveryEmail.trim().toLowerCase(), cleanCode, recoveryNewPassword)
      if (res.success) {
        setSuccessMessage('Palavra-passe alterada com sucesso! Inicie sessão com as suas novas credenciais.')
        setRecoveryStep(1)
        setRecoveryCode('')
        setRecoveryNewPassword('')
        setRecoveryConfirmPassword('')
        setLoginEmail(recoveryEmail.trim().toLowerCase())
        setLoginPassword(recoveryNewPassword)
        setActiveTab('login')
      } else {
        setErrorMessage(res.message || 'Não foi possível redefinir a palavra-passe.')
      }
    } catch (err) {
      setErrorMessage('Erro ao comunicar com o servidor para redefinir a palavra-passe.')
    } finally {
      setIsResettingPassword(false)
    }
  }

  return (
    <main className="min-h-dvh pt-24 sm:pt-28 pb-12 sm:pb-16 bg-slate-900 flex flex-col items-center justify-center px-3 sm:px-6 overflow-x-hidden">
      <div
        className={`w-full ${
          activeTab === 'registo' ? 'max-w-2xl' : 'max-w-lg'
        } bg-white border border-slate-200 shadow-2xl rounded-2xl overflow-hidden transition-all duration-300 my-auto`}
      >

        {/* Top Branding Banner */}
        <div className="bg-slate-950 px-5 sm:px-8 py-6 sm:py-8 text-white text-center relative overflow-hidden">
          <div className="absolute -top-12 -right-12 w-36 h-36 bg-primary/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-12 -left-12 w-36 h-36 bg-secondary/20 rounded-full blur-3xl pointer-events-none" />

          <Link href="/" className="inline-block mb-3">
            <Image
              src={arknetLogo}
              alt="ARKNET"
              width={160}
              height={160}
              className="h-10 sm:h-12 w-auto mx-auto object-contain"
            />
          </Link>

          <span className="inline-block text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.2em] text-primary bg-primary/10 px-3 py-1 rounded-full mb-1">
            Portal ARKNET
          </span>
          <h1 className="text-lg sm:text-xl font-black text-white uppercase tracking-wide">
            Acesso ao Sistema
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto px-2">
            Introduza as suas credenciais para aceder ao seu painel.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-slate-200 bg-slate-50 text-[11px] sm:text-xs font-bold uppercase tracking-wide">
          <button
            type="button"
            onClick={() => {
              setActiveTab('login')
              setErrorMessage('')
              setSuccessMessage('')
            }}
            className={`flex-1 py-3 sm:py-3.5 px-1 sm:px-3 text-center transition border-b-2 whitespace-nowrap ${
              activeTab === 'login'
                ? 'border-primary text-primary bg-white shadow-xs font-black'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <span className="hidden sm:inline">Iniciar </span>Sessão
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('registo')
              setErrorMessage('')
              setSuccessMessage('')
            }}
            className={`flex-1 py-3 sm:py-3.5 px-1 sm:px-3 text-center transition border-b-2 whitespace-nowrap ${
              activeTab === 'registo'
                ? 'border-secondary text-secondary bg-white shadow-xs font-black'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            Criar Conta
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('recuperar')
              setErrorMessage('')
              setSuccessMessage('')
            }}
            className={`flex-1 py-3 sm:py-3.5 px-1 sm:px-3 text-center transition border-b-2 whitespace-nowrap ${
              activeTab === 'recuperar'
                ? 'border-slate-800 text-slate-900 bg-white shadow-xs font-black'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            Recuperar<span className="hidden sm:inline"> Senha</span>
          </button>
        </div>

        {/* Form Container */}
        <div className="p-5 sm:p-7 md:p-8">
          {/* Active Session Alert */}
          {customer ? (
            <div className="mb-6 p-3.5 sm:p-4 bg-primary/5 border border-primary/20 text-slate-800 text-xs rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-bold text-slate-900 flex items-center gap-1.5 truncate">
                  <UserCheck className="h-4 w-4 text-primary shrink-0" />
                  Sessão ativa como {customer.name}
                </p>
                <p className="text-slate-500 font-mono text-[11px] mt-0.5 truncate">{customer.email}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Link
                  href="/cliente/perfil"
                  className="px-3 py-1.5 bg-primary text-white font-bold text-[11px] uppercase rounded hover:bg-primary/90 transition"
                >
                  Meu Perfil
                </Link>
                <button
                  type="button"
                  onClick={customerLogout}
                  className="px-3 py-1.5 bg-rose-50 border border-rose-200 text-rose-600 font-bold text-[11px] uppercase rounded hover:bg-rose-100 transition"
                >
                  Terminar Sessão
                </button>
              </div>
            </div>
          ) : adminUser ? (
            <div className="mb-6 p-3.5 sm:p-4 bg-slate-900 border border-slate-700 text-white text-xs rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-bold text-white flex items-center gap-1.5 truncate">
                  <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
                  Sessão ativa como {adminUser.name}
                </p>
                <p className="text-slate-400 font-mono text-[11px] mt-0.5 truncate">{adminUser.email}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Link
                  href={adminDestination}
                  className="px-3 py-1.5 bg-primary text-white font-bold text-[11px] uppercase rounded hover:bg-primary/90 transition"
                >
                  Painel de Administração
                </Link>
                <button
                  type="button"
                  onClick={adminLogout}
                  className="px-3 py-1.5 bg-rose-950/50 border border-rose-800 text-rose-300 font-bold text-[11px] uppercase rounded hover:bg-rose-900 transition"
                >
                  Terminar Sessão
                </button>
              </div>
            </div>
          ) : null}

          {/* Status Feedback */}
          {errorMessage && (
            <div className="mb-6 p-3.5 sm:p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold rounded-lg flex items-center gap-3">
              <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
              <span className="min-w-0 flex-1 break-words">{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="mb-6 p-3.5 sm:p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold rounded-lg flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
              <div className="min-w-0 flex-1">
                <p className="break-words">{successMessage}</p>
                {recoveryPreviewUrl && (
                  <a href={recoveryPreviewUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block underline break-all text-xs font-semibold">
                    Abrir email de teste
                  </a>
                )}
              </div>
            </div>
          )}

          {isLocked && (
            <div className="mb-6 p-4 bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold rounded flex items-center gap-3">
              <ShieldAlert className="h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <p>Acesso temporariamente bloqueado por segurança.</p>
                <p className="font-normal mt-0.5">
                  Aguarde <strong>{lockCountdown} segundos</strong> para tentar novamente.
                </p>
              </div>
            </div>
          )}

          {/* TAB 1: INICIAR SESSÃO (ÚNICO: ADMIN & CLIENTES) */}
          {activeTab === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Endereço de Email
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="ex: cliente@empresa.co.ao"
                    className="w-full pl-10 pr-4 py-3 text-base lg:text-sm min-h-[44px] bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:bg-white focus:border-primary focus:outline-none transition shadow-2xs"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="font-bold uppercase tracking-wider text-slate-700">
                    Palavra-passe
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('recuperar')
                      setRecoveryEmail(loginEmail)
                    }}
                    className="text-[11px] text-primary hover:underline font-semibold py-2 inline-flex items-center"
                  >
                    Esqueceu a palavra-passe?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type={showLoginPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-11 py-3 text-base lg:text-sm min-h-[44px] bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:bg-white focus:border-primary focus:outline-none font-mono transition shadow-2xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="absolute right-0 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-slate-700"
                    aria-label="Mostrar ou ocultar palavra-passe"
                  >
                    {showLoginPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-slate-300 text-primary focus:ring-primary h-4 w-4"
                  />
                  <span className="text-slate-600 text-xs">Lembrar neste dispositivo</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={isLoading || isLocked}
                className="w-full mt-2 bg-primary hover:bg-primary/90 text-white font-bold text-xs uppercase tracking-wider py-3.5 transition flex items-center justify-center gap-2 rounded-lg shadow-md disabled:opacity-60 cursor-pointer"
              >
                <span>{isLoading ? 'A autenticar...' : 'Entrar no Sistema'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

            </form>
          )}

          {/* TAB 2: CRIAR CONTA (NOVO CLIENTE) */}
          {activeTab === 'registo' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-4 text-xs">
              <div className="grid sm:grid-cols-2 gap-3.5 sm:gap-4">
                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Nome Completo / Representante *
                  </label>
                  <input
                    type="text"
                    required
                    value={regData.name}
                    onChange={(e) => setRegData({ ...regData, name: e.target.value })}
                    placeholder="João Miguel Silva"
                    className="w-full px-3.5 py-2.5 sm:py-3 text-base lg:text-sm min-h-[44px] bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:bg-white focus:border-secondary focus:outline-none transition shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Endereço de Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={regData.email}
                    onChange={(e) => setRegData({ ...regData, email: e.target.value })}
                    placeholder="cliente@empresa.co.ao"
                    className="w-full px-3.5 py-2.5 sm:py-3 text-base lg:text-sm min-h-[44px] bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:bg-white focus:border-secondary focus:outline-none font-mono transition shadow-2xs"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3.5 sm:gap-4">
                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Telefone de Contacto *
                  </label>
                  <input
                    type="tel"
                    required
                    value={regData.phone}
                    onChange={(e) => setRegData({ ...regData, phone: e.target.value })}
                    placeholder="+244 923 000 000"
                    className="w-full px-3.5 py-2.5 sm:py-3 text-base lg:text-sm min-h-[44px] bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:bg-white focus:border-secondary focus:outline-none font-mono transition shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Empresa / Instituição
                  </label>
                  <input
                    type="text"
                    value={regData.company}
                    onChange={(e) => setRegData({ ...regData, company: e.target.value })}
                    placeholder="Particular ou Empresa Lda"
                    className="w-full px-3.5 py-2.5 sm:py-3 text-base lg:text-sm min-h-[44px] bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:bg-white focus:border-secondary focus:outline-none transition shadow-2xs"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3.5 sm:gap-4">
                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    NIF (Opcional)
                  </label>
                  <input
                    type="text"
                    value={regData.nif}
                    onChange={(e) => setRegData({ ...regData, nif: e.target.value })}
                    placeholder="5400000000"
                    className="w-full px-3.5 py-2.5 sm:py-3 text-base lg:text-sm min-h-[44px] bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:bg-white focus:border-secondary focus:outline-none font-mono transition shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Cidade
                  </label>
                  <input
                    type="text"
                    value={regData.city}
                    onChange={(e) => setRegData({ ...regData, city: e.target.value })}
                    placeholder="Luanda"
                    className="w-full px-3.5 py-2.5 sm:py-3 text-base lg:text-sm min-h-[44px] bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:bg-white focus:border-secondary focus:outline-none transition shadow-2xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Endereço / Morada de Entrega
                </label>
                <input
                  type="text"
                  value={regData.address}
                  onChange={(e) => setRegData({ ...regData, address: e.target.value })}
                  placeholder="ex: Rua Amílcar Cabral, Nº 45, Maianga, Luanda"
                  className="w-full px-3.5 py-2.5 sm:py-3 text-base sm:text-sm min-h-[44px] bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:bg-white focus:border-secondary focus:outline-none transition shadow-2xs"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3.5 sm:gap-4 pt-1">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block font-bold uppercase tracking-wider text-slate-700">
                      Palavra-passe *
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowRegPassword(!showRegPassword)}
                      className="text-[11px] text-slate-500 hover:text-slate-800 flex items-center gap-1 font-semibold"
                    >
                      {showRegPassword ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                      <span>{showRegPassword ? 'Ocultar' : 'Ver'}</span>
                    </button>
                  </div>
                  <input
                    type={showRegPassword ? 'text' : 'password'}
                    required
                    value={regData.password}
                    onChange={(e) => setRegData({ ...regData, password: e.target.value })}
                    placeholder="Mín. 8 caracteres (A-Z, a-z, 0-9, !@#)"
                    className="w-full px-3.5 py-2.5 sm:py-3 text-base lg:text-sm min-h-[44px] bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:bg-white focus:border-secondary focus:outline-none font-mono transition shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Confirmar Palavra-passe *
                  </label>
                  <input
                    type={showRegPassword ? 'text' : 'password'}
                    required
                    value={regData.confirmPassword}
                    onChange={(e) => setRegData({ ...regData, confirmPassword: e.target.value })}
                    placeholder="Repita a palavra-passe"
                    className="w-full px-3.5 py-2.5 sm:py-3 text-base lg:text-sm min-h-[44px] bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:bg-white focus:border-secondary focus:outline-none font-mono transition shadow-2xs"
                  />
                </div>
              </div>

              {/* Requisitos da palavra-passe */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-[11px] space-y-1.5">
                <span className="font-bold text-slate-600 block uppercase text-[10px] tracking-wider">
                  Critérios de Segurança da Palavra-passe:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-3 gap-y-1 text-slate-500">
                  <span className={`flex items-center gap-1.5 ${regData.password.length >= 8 ? 'text-emerald-600 font-bold' : ''}`}>
                    {regData.password.length >= 8 ? '✓' : '•'} Mínimo 8 caracteres
                  </span>
                  <span className={`flex items-center gap-1.5 ${/[A-Z]/.test(regData.password) ? 'text-emerald-600 font-bold' : ''}`}>
                    {/[A-Z]/.test(regData.password) ? '✓' : '•'} 1 Maiúscula (A-Z)
                  </span>
                  <span className={`flex items-center gap-1.5 ${/[a-z]/.test(regData.password) ? 'text-emerald-600 font-bold' : ''}`}>
                    {/[a-z]/.test(regData.password) ? '✓' : '•'} 1 Minúscula (a-z)
                  </span>
                  <span className={`flex items-center gap-1.5 ${/[0-9]/.test(regData.password) ? 'text-emerald-600 font-bold' : ''}`}>
                    {/[0-9]/.test(regData.password) ? '✓' : '•'} 1 Número (0-9)
                  </span>
                  <span className={`flex items-center gap-1.5 sm:col-span-2 lg:col-span-1 ${/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?]/.test(regData.password) ? 'text-emerald-600 font-bold' : ''}`}>
                    {/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?]/.test(regData.password) ? '✓' : '•'} 1 Símbolo especial (!@#$)
                  </span>
                </div>
              </div>

              <div className="pt-2">
                <label className="flex items-start gap-2.5 cursor-pointer text-slate-600">
                  <input
                    type="checkbox"
                    checked={regData.acceptTerms}
                    onChange={(e) => setRegData({ ...regData, acceptTerms: e.target.checked })}
                    className="mt-0.5 rounded border-slate-300 text-secondary focus:ring-secondary h-4 w-4 shrink-0"
                  />
                  <span className="text-xs leading-snug">
                    Concordo com os Termos de Serviço e Política de Privacidade da ARKNET.
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full mt-3 bg-secondary hover:bg-secondary/90 text-white font-bold text-xs uppercase tracking-wider py-3.5 transition flex items-center justify-center gap-2 rounded-lg shadow-md disabled:opacity-60 cursor-pointer"
              >
                <span>{isLoading ? 'A criar conta...' : 'Concluir Registo e Aceder'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          )}

          {/* TAB 3: RECUPERAR PALAVRA-PASSE */}
          {activeTab === 'recuperar' && (
            <div className="space-y-4">
              {/* Indicador Visual de Passos Fluido e Responsivo */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                <span className={`flex items-center gap-1.5 shrink-0 ${recoveryStep === 1 ? 'text-primary font-black' : recoveryStep > 1 ? 'text-emerald-600 font-bold' : ''}`}>
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${recoveryStep === 1 ? 'bg-primary text-white shadow-xs' : recoveryStep > 1 ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100'}`}>
                    {recoveryStep > 1 ? '✓' : '1'}
                  </span>
                  Email
                </span>
                <div className="h-px flex-1 bg-slate-200 mx-1.5 sm:mx-2" />
                <span className={`flex items-center gap-1.5 shrink-0 ${recoveryStep === 2 ? 'text-primary font-black' : recoveryStep > 2 ? 'text-emerald-600 font-bold' : ''}`}>
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${recoveryStep === 2 ? 'bg-primary text-white shadow-xs' : recoveryStep > 2 ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100'}`}>
                    {recoveryStep > 2 ? '✓' : '2'}
                  </span>
                  Código
                </span>
                <div className="h-px flex-1 bg-slate-200 mx-1.5 sm:mx-2" />
                <span className={`flex items-center gap-1.5 shrink-0 ${recoveryStep === 3 ? 'text-primary font-black' : ''}`}>
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${recoveryStep === 3 ? 'bg-primary text-white shadow-xs' : 'bg-slate-100'}`}>
                    3
                  </span>
                  <span className="hidden sm:inline">Nova </span>Senha
                </span>
              </div>

              {/* PASSO 1: INTRODUZIR EMAIL */}
              {recoveryStep === 1 && (
                <form onSubmit={handleSendRecoveryCode} className="space-y-4 text-xs">
                  <div className="p-3.5 sm:p-4 bg-slate-50 border border-slate-200 text-slate-600 rounded-lg leading-relaxed">
                    <p className="font-bold text-slate-800 mb-1">Recuperação de Palavra-passe</p>
                    <p>
                      Introduza o endereço de email associado à sua conta. Enviaremos um código de verificação de 6 dígitos para repor o seu acesso.
                    </p>
                  </div>

                  <div>
                    <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Endereço de Email
                    </label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <input
                        type="email"
                        required
                        value={recoveryEmail}
                        onChange={(e) => setRecoveryEmail(e.target.value)}
                        placeholder="seu.email@exemplo.com"
                        className="w-full pl-10 pr-4 py-3 text-base lg:text-sm min-h-[44px] bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:bg-white focus:border-primary focus:outline-none font-mono transition shadow-2xs"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSendingRecovery}
                    className="w-full bg-slate-900 hover:bg-primary text-white font-bold text-xs uppercase tracking-wider py-3.5 transition flex items-center justify-center gap-2 rounded-lg shadow-md disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {isSendingRecovery ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        <span>A Enviar Código...</span>
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        <span>Enviar Código de Verificação</span>
                      </>
                    )}
                  </button>
                </form>
              )}

              {/* PASSO 2: VALIDAR CÓDIGO (APENAS O CÓDIGO) */}
              {recoveryStep === 2 && (
                <form onSubmit={handleVerifyCodeSubmit} className="space-y-4 text-xs">
                  {/* Destinatário */}
                  <div className="p-3 bg-slate-100 border border-slate-200 text-slate-800 text-xs rounded-lg flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900">Código enviado para:</p>
                      <p className="text-slate-600 truncate font-mono text-[11px]">{recoveryEmail}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setRecoveryStep(1)
                        setErrorMessage('')
                        setSuccessMessage('')
                      }}
                      className="px-2.5 py-1 bg-white border border-slate-300 text-slate-700 text-[11px] font-bold rounded-md hover:bg-slate-50 shrink-0 cursor-pointer"
                    >
                      Alterar email
                    </button>
                  </div>

                  {/* Campo do Código */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="font-bold uppercase tracking-wider text-slate-700">
                        Código de 6 Dígitos
                      </label>
                      <button
                        type="button"
                        onClick={handleResendCode}
                        disabled={resendCooldown > 0 || isSendingRecovery}
                        className="text-[11px] text-primary font-bold hover:underline disabled:text-slate-400 disabled:no-underline flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className={`h-3 w-3 ${isSendingRecovery ? 'animate-spin' : ''}`} />
                        {resendCooldown > 0 ? `Reenviar em ${resendCooldown}s` : 'Reenviar código'}
                      </button>
                    </div>
                    <input
                      type="text"
                      required
                      autoFocus
                      maxLength={6}
                      value={recoveryCode}
                      onChange={(e) => setRecoveryCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="000000"
                      className="w-full px-3 py-2.5 sm:py-3 text-center font-mono text-xl sm:text-2xl tracking-[0.25em] sm:tracking-[0.35em] font-bold border border-slate-300 bg-slate-50 focus:bg-white focus:border-primary focus:outline-none rounded-lg shadow-inner"
                    />
                    <p className="text-[11px] text-slate-500 mt-1.5 text-center">
                      Introduza os 6 números recebidos no seu correio eletrónico.
                    </p>
                  </div>

                  {/* Nota de Ajuda */}
                  <div className="p-2.5 bg-amber-50 border border-amber-200 text-amber-800 rounded-lg text-[11px] leading-relaxed">
                    <strong>Não recebeu o código?</strong> Verifique a sua pasta de <strong>Spam</strong> ou <strong>Lixo Eletrónico</strong>.
                  </div>

                  {/* Botões de Ação */}
                  <div className="flex items-center gap-2.5 sm:gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setRecoveryStep(1)
                        setErrorMessage('')
                        setSuccessMessage('')
                      }}
                      className="px-3.5 sm:px-4 py-3 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 uppercase rounded-lg cursor-pointer"
                    >
                      Voltar
                    </button>
                    <button
                      type="submit"
                      disabled={isValidatingCode || recoveryCode.replace(/\D/g, '').length !== 6}
                      className="flex-1 bg-primary hover:bg-primary/90 text-white font-bold text-xs uppercase tracking-wider py-3 transition flex items-center justify-center gap-2 rounded-lg shadow-md disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                      {isValidatingCode ? (
                        <>
                          <RefreshCw className="h-4 w-4 animate-spin" />
                          <span>A Validar Código...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Validar Código</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}

              {/* PASSO 3: DEFINIR NOVA PALAVRA-PASSE (SÓ APARECE APÓS CÓDIGO VALIDADO) */}
              {recoveryStep === 3 && (
                <form onSubmit={handleResetPasswordSubmit} className="space-y-4 text-xs">
                  {/* Status Validado */}
                  <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <div className="min-w-0 text-[11px]">
                      <p className="font-bold text-emerald-900">Código validado com sucesso</p>
                      <p className="text-emerald-700 truncate">Conta: <span className="font-mono font-semibold">{recoveryEmail}</span></p>
                    </div>
                  </div>

                  {/* Nova Palavra-passe */}
                  <div>
                    <label className="block font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Nova Palavra-passe
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <input
                        type={showRecoveryPassword ? 'text' : 'password'}
                        required
                        autoFocus
                        value={recoveryNewPassword}
                        onChange={(e) => setRecoveryNewPassword(e.target.value)}
                        placeholder="Mínimo 8 caracteres (A-Z, a-z, 0-9, !@#)"
                        className="w-full pl-10 pr-11 py-2.5 sm:py-3 text-base lg:text-sm min-h-[44px] border border-slate-300 bg-slate-50 focus:bg-white focus:border-primary focus:outline-none font-mono rounded-lg transition shadow-2xs"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRecoveryPassword(!showRecoveryPassword)}
                        className="absolute right-0 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-slate-600"
                        aria-label="Mostrar ou ocultar nova palavra-passe"
                      >
                        {showRecoveryPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Medidor da força da nova palavra-passe */}
                  {recoveryNewPassword && (
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
                      <div className="flex justify-between items-center text-[10px]">
                        <span className="font-bold uppercase text-slate-500">Força da palavra-passe:</span>
                        <span className={`font-bold ${getStrengthLabel(getRecoveryStrength()).text}`}>
                          {getStrengthLabel(getRecoveryStrength()).label}
                        </span>
                      </div>
                      <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${getStrengthLabel(getRecoveryStrength()).color}`}
                          style={{ width: `${getRecoveryStrength()}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Confirmar Nova Palavra-passe */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="font-bold uppercase tracking-wider text-slate-700">
                        Confirmar Nova Palavra-passe
                      </label>
                      {recoveryConfirmPassword.length > 0 && (
                        <span className={`text-[10px] font-bold ${recPasswordsMatch ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {recPasswordsMatch ? '✓ Coincidem' : '✗ Não coincide'}
                        </span>
                      )}
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <input
                        type={showRecoveryConfirmPassword ? 'text' : 'password'}
                        required
                        value={recoveryConfirmPassword}
                        onChange={(e) => setRecoveryConfirmPassword(e.target.value)}
                        placeholder="Repita a nova palavra-passe"
                        className="w-full pl-10 pr-11 py-2.5 sm:py-3 text-base lg:text-sm min-h-[44px] border border-slate-300 bg-slate-50 focus:bg-white focus:border-primary focus:outline-none font-mono rounded-lg transition shadow-2xs"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRecoveryConfirmPassword(!showRecoveryConfirmPassword)}
                        className="absolute right-0 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-slate-600"
                        aria-label="Mostrar ou ocultar confirmação da palavra-passe"
                      >
                        {showRecoveryConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Botões de Ação */}
                  <div className="flex items-center gap-2.5 sm:gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setRecoveryStep(2)
                        setErrorMessage('')
                        setSuccessMessage('')
                      }}
                      className="px-3.5 sm:px-4 py-3 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 uppercase rounded-lg cursor-pointer"
                    >
                      Voltar
                    </button>
                    <button
                      type="submit"
                      disabled={isResettingPassword || !recPasswordsMatch || getRecoveryStrength() < 60}
                      className="flex-1 bg-primary hover:bg-primary/90 text-white font-bold text-xs uppercase tracking-wider py-3 transition flex items-center justify-center gap-2 rounded-lg shadow-md disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                      {isResettingPassword ? (
                        <>
                          <RefreshCw className="h-4 w-4 animate-spin" />
                          <span>A Guardar...</span>
                        </>
                      ) : (
                        <>
                          <Check className="h-4 w-4" />
                          <span>Guardar Nova Palavra-passe</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </main>
  )
}

export default function UnifiedLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen pt-32 pb-20 bg-slate-900 flex items-center justify-center">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <UnifiedLoginForm />
    </Suspense>
  )
}
