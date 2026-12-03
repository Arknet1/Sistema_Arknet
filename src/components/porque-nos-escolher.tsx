'use client'

import { motion } from "framer-motion"
import { Cpu, ShieldCheck, Headphones, TrendingUp, Clock, Award, ArrowRight } from "lucide-react"
import Link from "next/link"
import { mockWhyChooseUs } from "@/lib/mock-data"

const icons = [Cpu, ShieldCheck, Headphones, TrendingUp, Clock, Award]

const headerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1 } },
}

const cardContainerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09 } },
}

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const

const cardVariants = {
  hidden: { opacity: 0, y: 32, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: EASE_OUT_EXPO } },
}

export default function PorqueNosEscolher() {
  const diferenciais = mockWhyChooseUs.map((item, index) => ({
    icon: icons[index % icons.length],
    title: item.title,
    text: item.description,
    number: String(index + 1).padStart(2, '0'),
  }))

  return (
    <section id="porque-nos-escolher" className="py-28 bg-slate-950 text-white">
      <div className="max-w-7xl mx-auto px-6">

        {/* Header */}
        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
          variants={headerVariants}
          className="mb-16"
        >
          <div>
            <div className="overflow-hidden">
              <motion.h2
                variants={{
                  hidden: { y: "100%" },
                  show: { y: 0, transition: { duration: 0.8, ease: EASE_OUT_EXPO } },
                }}
                className="text-[clamp(1.75rem,4vw,3rem)] font-extrabold text-white leading-[1.1] max-w-lg"
              >
                O seu parceiro<br />estratégico em<br />tecnologia
              </motion.h2>
            </div>
          </div>
        </motion.div>

        {/* Cartões com entrada faseada */}
        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-80px" }}
          variants={cardContainerVariants}
          className="grid sm:grid-cols-2 lg:grid-cols-3 gap-px bg-white/10"
        >
          {diferenciais.map((item, index) => {
            const Icon = item.icon
            return (
              <motion.div
                key={index}
                variants={cardVariants}
                className="group bg-slate-950 p-8 hover:bg-slate-900 transition-colors duration-300 relative overflow-hidden"
              >
                {/* Número de fundo, ampliado ao passar o cursor */}
                <motion.span
                  className="absolute top-4 right-4 text-7xl font-black text-white/[0.04] leading-none select-none group-hover:text-white/[0.07] transition-colors duration-500"
                >
                  {item.number}
                </motion.span>

                <div className="relative z-10">
                  <div
                    className="mb-6 p-3.5 w-fit bg-primary/10 border border-primary/20 text-primary group-hover:bg-primary group-hover:text-white transition-all duration-300 rounded"
                  >
                    <Icon className="h-6 w-6" />
                  </div>

                  <h3 className="text-lg font-bold text-white mb-3">
                    {item.title}
                  </h3>

                  <p className="text-sm leading-relaxed text-slate-400">
                    {item.text}
                  </p>
                </div>
              </motion.div>
            )
          })}
        </motion.div>

        {/* CTA Strip */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          viewport={{ once: true }}
          className="mt-16 border border-white/10 p-6 sm:p-10 md:p-12 flex flex-col md:flex-row items-center justify-between gap-8"
        >
          <div>
            <p className="text-secondary text-xs font-bold uppercase tracking-[0.2em] mb-3">Pronto para começar?</p>
            <h3 className="text-2xl md:text-3xl font-extrabold text-white leading-snug max-w-md">
              Transforme a infraestrutura do seu negócio hoje
            </h3>
            <p className="mt-3 text-slate-400 text-sm leading-relaxed max-w-sm">
              A nossa equipa responde em menos de 24 horas com uma proposta personalizada.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 sm:gap-4 w-full md:w-auto shrink-0">
            <motion.div whileHover={{ y: -3 }} whileTap={{ scale: 0.96 }} className="inline-flex w-full sm:w-auto">
              <Link
                href="#contacto"
                className="w-full sm:w-auto justify-center inline-flex items-center gap-2 bg-secondary px-6 sm:px-8 py-4 text-sm font-semibold text-white hover:bg-secondary/90 transition shadow-lg shadow-secondary/20"
              >
                Solicitar Proposta
                <ArrowRight className="h-4 w-4" />
              </Link>
            </motion.div>
            <motion.div whileHover={{ y: -3 }} whileTap={{ scale: 0.96 }} className="inline-flex w-full sm:w-auto">
              <Link
                href="/loja"
                className="w-full sm:w-auto justify-center inline-flex items-center gap-2 border border-white/15 px-6 sm:px-8 py-4 text-sm font-semibold text-white hover:border-white/30 hover:bg-white/5 transition"
              >
                Ver Loja
              </Link>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
