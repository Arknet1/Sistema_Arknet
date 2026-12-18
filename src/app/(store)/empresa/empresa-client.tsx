'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { motion } from 'framer-motion'
import {
  ChevronRight,
  ShieldCheck,
  CheckCircle2,
  Clock,
  TrendingUp,
  Target,
  Eye,
  Award,
  Cpu,
  Headphones,
  Building2,
  Sparkles,
  Handshake,
  Briefcase,
} from 'lucide-react'
import deepConnection from '@/assets/projectos e actividades/deepconection.webp'
import executiveGeneral from '@/assets/about2.jpg'
import executiveTechnical from '@/assets/about3.jpg'
import executiveCommercial from '@/assets/office.jpeg'
import { mockAboutUs, mockWhyChooseUs } from '@/lib/mock-data'
import { dataStore, ExecutiveMember } from '@/lib/data-store'
import { CountUp } from '@/components/count-up'
import TalentosSection from '@/components/talentos-section'
import TicketsSection from '@/components/tickets-section'
import Footer from '@/components/footer'

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const

const containerVariants = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.12,
    },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 30, scale: 0.98 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.6, ease: EASE_OUT_EXPO },
  },
}

const whyIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  Cpu: Cpu,
  ShieldCheck: ShieldCheck,
  Headphones: Headphones,
  TrendingUp: TrendingUp,
  Clock: Clock,
  Award: Award,
}

export default function EmpresaClient() {
  const [executiveTeam, setExecutiveTeam] = useState<ExecutiveMember[]>(dataStore.getSettings().executiveTeam)

  useEffect(() => {
    const sync = () => setExecutiveTeam(dataStore.getSettings().executiveTeam)
    sync()
    return dataStore.subscribe(sync)
  }, [])

  const metrics = [
    { to: 10, suffix: '+', label: 'Anos no Mercado Angolano' },
    { to: 500, suffix: '+', label: 'Clientes & Projetos Satisfeitos' },
    { to: 7, suffix: '', label: 'Áreas de Especialização' },
    { to: 100, suffix: '%', label: 'Compromisso com a Qualidade' },
  ]

  return (
    <main className="min-h-screen bg-slate-50">
      {/* 1. Hero Header */}
      <section className="pt-32 pb-20 bg-slate-950 text-white relative isolate overflow-hidden border-b border-slate-800">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-secondary/10 rounded-full blur-3xl pointer-events-none" />
        </div>

        <div className="max-w-7xl mx-auto px-6 relative z-10">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 mb-6 uppercase tracking-wider">
            <Link href="/" className="hover:text-white transition">
              Início
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-slate-600" />
            <span className="text-primary font-bold">Sobre a ARKNET</span>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: EASE_OUT_EXPO }}
            className="max-w-3xl"
          >
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/30 text-primary text-xs font-bold uppercase tracking-widest mb-4">
              <Building2 className="h-3.5 w-3.5" />
              Institucional ARKNET
            </span>
            <h1 className="text-[clamp(1.75rem,5.5vw,3.75rem)] font-black text-white leading-[1.1] tracking-tight break-words">
              Inovação, conectividade e transformação digital
            </h1>
            <p className="mt-6 text-base sm:text-lg text-slate-300 leading-relaxed">
              Conheça a nossa trajetória, os valores que orientam as nossas soluções e o nosso compromisso com a modernização tecnológica de Angola.
            </p>
          </motion.div>
        </div>
      </section>

      {/* 2. Institutional Overview & Image */}
      <section className="py-24 bg-white overflow-hidden">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid md:grid-cols-12 gap-12 lg:gap-16 items-center">
            {/* Image Col */}
            <div className="md:col-span-5 relative order-2 md:order-1">
              <motion.div
                initial={{ clipPath: 'inset(0 100% 0 0)' }}
                whileInView={{ clipPath: 'inset(0 0% 0 0)' }}
                transition={{ duration: 0.9, ease: EASE_OUT_EXPO }}
                viewport={{ once: true }}
                className="relative h-[420px] md:h-[500px] overflow-hidden shadow-2xl border border-slate-200"
              >
                <Image
                  src={deepConnection}
                  alt="Infraestrutura de conectividade da ARKNET"
                  fill
                  className="object-cover"
                />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.8, y: 20 }}
                whileInView={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.3, ease: EASE_OUT_EXPO }}
                viewport={{ once: true }}
                className="absolute bottom-3 right-3 md:-bottom-6 md:-right-6 bg-primary text-white p-5 sm:p-6 shadow-2xl hidden sm:block"
              >
                <p className="text-4xl font-black">10+</p>
                <p className="text-xs font-medium text-white/80 uppercase tracking-wider mt-1">
                  Anos de experiência comprovada
                </p>
              </motion.div>
            </div>

            {/* Text Col */}
            <motion.div
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.2 }}
              variants={containerVariants}
              className="md:col-span-7 order-1 md:order-2 space-y-6"
            >
              <motion.h2 variants={itemVariants} className="text-3xl sm:text-4xl font-extrabold text-slate-900 leading-[1.15]">
                Tecnologia de ponta pensada para a realidade do mercado angolano
              </motion.h2>
              <motion.p variants={itemVariants} className="text-base text-slate-600 leading-relaxed">
                {mockAboutUs.institutionalText}
              </motion.p>
              <motion.p variants={itemVariants} className="text-sm text-slate-500 leading-relaxed bg-slate-50 p-5 border-l-4 border-primary italic">
                &ldquo;{mockAboutUs.presentationLetter}&rdquo;
              </motion.p>

              {/* Badges Grid */}
              <motion.div variants={itemVariants} className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-4 pt-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 text-primary rounded">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <span className="text-xs sm:text-sm font-bold text-slate-800">
                    Certificação Internacional
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 text-primary rounded">
                    <Clock className="h-5 w-5" />
                  </div>
                  <span className="text-xs sm:text-sm font-bold text-slate-800">
                    Suporte Técnico 24/7
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 text-primary rounded">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                  <span className="text-xs sm:text-sm font-bold text-slate-800">
                    Resposta em menos de 24h
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 text-primary rounded">
                    <TrendingUp className="h-5 w-5" />
                  </div>
                  <span className="text-xs sm:text-sm font-bold text-slate-800">
                    Resultados Mensuráveis
                  </span>
                </div>
              </motion.div>
            </motion.div>
          </div>

          {/* Metrics Counter Bar */}
          <motion.div
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.2 }}
            variants={containerVariants}
            className="mt-16 sm:mt-20 grid grid-cols-2 md:grid-cols-4 bg-slate-900 text-white overflow-hidden shadow-xl"
          >
            {metrics.map((metric, idx) => (
              <motion.div
                variants={itemVariants}
                key={idx}
                className="p-4 sm:p-8 text-center group hover:bg-primary transition-all duration-300 border-slate-800 border-b md:border-b-0 odd:border-r md:border-r md:last:border-r-0 [&:nth-last-child(-n+2)]:border-b-0"
              >
                <p className="text-3xl sm:text-5xl font-black text-white">
                  <CountUp to={metric.to} suffix={metric.suffix} duration={1.8 + idx * 0.15} />
                </p>
                <p className="mt-2 text-xs sm:text-sm text-slate-400 group-hover:text-white/90 font-medium">
                  {metric.label}
                </p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* 3. Missão, Visão e Valores: Estrutura Clara com Valores Destacados */}
      <section className="py-20 bg-slate-50 text-slate-900 relative overflow-hidden border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-6 relative z-10">
          {/* Section Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center max-w-2xl mx-auto mb-12"
          >
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold uppercase tracking-widest mb-3">
              <Sparkles className="h-3.5 w-3.5" />
              Propósito & Princípios
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900">
              Missão, Visão e Valores
            </h2>
            <p className="text-sm text-slate-500 mt-2">
              O alicerce que orienta cada projeto, intervenção técnica e parceria na ARKNET.
            </p>
          </motion.div>

          {/* Top Block: Missão e Visão (2 Cards Principais) */}
          <motion.div
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.15 }}
            variants={containerVariants}
            className="grid md:grid-cols-2 gap-8 mb-14"
          >
            {/* Missão Card */}
            <motion.div
              variants={itemVariants}
              className="bg-white border border-slate-200 p-8 rounded-xl shadow-xs hover:shadow-md hover:border-primary/40 transition-all duration-300 flex flex-col justify-between relative overflow-hidden group"
            >
              <div className="absolute top-0 left-0 right-0 h-1 bg-primary" />
              <div>
                <div className="flex items-center justify-between mb-5">
                  <div className="p-3 bg-primary/10 text-primary rounded-lg border border-primary/20">
                    <Target className="h-6 w-6" />
                  </div>
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider px-2.5 py-1 bg-slate-100 text-slate-600 rounded-md border border-slate-200">
                    Propósito
                  </span>
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-3">Nossa Missão</h3>
                <p className="text-sm text-slate-600 leading-relaxed font-normal">
                  {mockAboutUs.mission}
                </p>
              </div>
            </motion.div>

            {/* Visão Card */}
            <motion.div
              variants={itemVariants}
              className="bg-white border border-slate-200 p-8 rounded-xl shadow-xs hover:shadow-md hover:border-secondary/40 transition-all duration-300 flex flex-col justify-between relative overflow-hidden group"
            >
              <div className="absolute top-0 left-0 right-0 h-1 bg-secondary" />
              <div>
                <div className="flex items-center justify-between mb-5">
                  <div className="p-3 bg-secondary/10 text-secondary rounded-lg border border-secondary/20">
                    <Eye className="h-6 w-6" />
                  </div>
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider px-2.5 py-1 bg-slate-100 text-slate-600 rounded-md border border-slate-200">
                    Horizonte 2030
                  </span>
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-3">Nossa Visão</h3>
                <p className="text-sm text-slate-600 leading-relaxed font-normal">
                  {mockAboutUs.vision}
                </p>
              </div>
            </motion.div>
          </motion.div>

          {/* Bottom Block: Estrutura dos 3 Valores */}
          <div className="border-t border-slate-200/80 pt-12">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="text-center max-w-xl mx-auto mb-10"
            >
              <h3 className="text-2xl font-extrabold text-slate-900">
                Os Nossos Valores Fundamentais
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Princípios que sustentam o nosso compromisso diário com a qualidade e com os nossos clientes.
              </p>
            </motion.div>

            <motion.div
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.15 }}
              variants={containerVariants}
              className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {[
                {
                  title: 'Excelência Técnica',
                  desc: 'Compromisso intransigente com as melhores práticas de engenharia e padrões internacionais.',
                  icon: Award,
                  badgeColor: 'text-primary bg-primary/10 border-primary/20',
                  accentColor: 'bg-primary',
                },
                {
                  title: 'Inovação & Futuro',
                  desc: 'Tecnologias de ponta preparadas para escalar e responder aos desafios digitais modernos.',
                  icon: Cpu,
                  badgeColor: 'text-secondary bg-secondary/10 border-secondary/20',
                  accentColor: 'bg-secondary',
                },
                {
                  title: 'Segurança & Fiabilidade',
                  desc: 'Proteção máxima de dados, estabilidade operacional e arquiteturas redundantes.',
                  icon: ShieldCheck,
                  badgeColor: 'text-primary bg-primary/10 border-primary/20',
                  accentColor: 'bg-primary',
                },
              ].map((val, idx) => {
                const ValIcon = val.icon
                return (
                  <motion.div
                    variants={itemVariants}
                    key={idx}
                    className="bg-white border border-slate-200 p-6 rounded-xl shadow-2xs hover:shadow-md hover:border-slate-300 transition-all duration-300 flex flex-col justify-between relative overflow-hidden group"
                  >
                    <div className={`absolute top-0 left-0 bottom-0 w-1 ${val.accentColor}`} />

                    <div className="pl-2">
                      <div className="flex items-center justify-between mb-4">
                        <div className={`p-2.5 rounded-lg border ${val.badgeColor}`}>
                          <ValIcon className="h-5 w-5" />
                        </div>
                        <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">
                          Pilar 0{idx + 1}
                        </span>
                      </div>

                      <h4 className="text-base font-bold text-slate-900 mb-2">
                        {val.title}
                      </h4>

                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {val.desc}
                      </p>
                    </div>
                  </motion.div>
                )
              })}
            </motion.div>
          </div>
        </div>
      </section>

      {/* 4. Corpo Executivo */}
      <section className="py-24 bg-white border-b border-slate-200 overflow-hidden">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="mb-12"
          >
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 text-primary text-xs font-bold uppercase tracking-[0.18em] mb-4">
                Corpo Executivo
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 leading-tight">
                Liderança que transforma estratégia em execução
              </h2>
            </div>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.15 }}
            variants={containerVariants}
            className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5"
          >
            {executiveTeam.map((executive, index) => {
              const fallbackImages = [executiveGeneral, executiveTechnical, executiveCommercial, executiveGeneral]
              const executiveIcons = [Building2, ShieldCheck, Handshake, Briefcase]
              const executiveAccents = ['bg-primary', 'bg-secondary', 'bg-primary', 'bg-secondary']
              const ExecutiveIcon = executiveIcons[index] || Building2
              const executiveImage = executive.image || fallbackImages[index] || executiveGeneral
              return (
                <motion.article
                  variants={itemVariants}
                  key={executive.id || executive.title || index}
                  className="group relative overflow-hidden border border-slate-200 bg-slate-950 text-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
                >
                  <div className={`absolute inset-x-0 top-0 h-1 ${executiveAccents[index] || 'bg-primary'}`} />
                  <div className="relative h-48 overflow-hidden">
                    <Image
                      src={executiveImage}
                      alt={`${executive.title} da ARKNET`}
                      fill
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent" />
                    <div className="absolute left-6 bottom-5 flex h-11 w-11 items-center justify-center border border-white/20 bg-slate-950/70 text-white backdrop-blur-sm">
                      <ExecutiveIcon className="h-5 w-5" />
                    </div>
                    <span className="absolute right-6 top-5 font-mono text-3xl font-bold text-white/80">{String(index + 1).padStart(2, '0')}</span>
                  </div>
                  <div className="p-8 pt-6">
                    <h3 className="text-xl font-bold text-white">{executive.title}</h3>
                    <div className={`mt-4 h-px w-12 ${executiveAccents[index] || 'bg-primary'}`} />
                    <p className="mt-5 text-sm leading-7 text-slate-300">{executive.description}</p>
                  </div>
                </motion.article>
              )
            })}
          </motion.div>
        </div>
      </section>

      {/* 5. Por que Escolher a ARKNET */}
      <section className="py-24 bg-slate-950 text-white overflow-hidden">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="mb-16"
          >
            <div>
              <h2 className="text-3xl sm:text-5xl font-extrabold text-white leading-[1.1] max-w-lg">
                Por que as empresas escolhem a ARKNET
              </h2>
            </div>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.15 }}
            variants={containerVariants}
            className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {mockWhyChooseUs.map((item, index) => {
              const Icon = whyIcons[item.icon] || Cpu
              const number = String(index + 1).padStart(2, '0')

              return (
                <motion.div
                  variants={itemVariants}
                  key={item.id}
                  className="bg-slate-900/90 border border-slate-800 p-8 hover:border-primary/60 transition-all duration-300 relative overflow-hidden group"
                >
                  <span className="absolute top-4 right-4 text-7xl font-black text-white/[0.03] select-none group-hover:text-white/[0.07] transition-colors">
                    {number}
                  </span>

                  <div className="relative z-10">
                    <div className="mb-6 p-3 w-fit bg-primary/20 text-primary group-hover:bg-primary group-hover:text-white transition-all duration-300">
                      <Icon className="h-6 w-6" />
                    </div>

                    <h3 className="text-lg font-bold text-white mb-3">
                      {item.title}
                    </h3>

                    <p className="text-sm leading-relaxed text-slate-400">
                      {item.description}
                    </p>
                  </div>
                </motion.div>
              )
            })}
          </motion.div>
        </div>
      </section>

      {/* 6. Talentos */}
      <TalentosSection />

      {/* 7. Ouvidoria & Reclamações Section */}
      <TicketsSection id="ouvidoria-empresa" />

      {/* Footer */}
      <Footer />
    </main>
  )
}

