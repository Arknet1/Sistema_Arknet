# Levantamento Técnico — Portal ARKNET & Loja J.Matos Tecnologias

**Projecto:** `jmatos-site` (`package.json`) — Portal Corporativo **ARKNET Angola** & Loja Online **J.Matos Tecnologia**  
**Data do levantamento:** 15 de Dezembro de 2026  
**Âmbito:** Análise estática integral do código-fonte existente no repositório (sem alterações ao código). Itens de infra-estrutura externa ou decisões operacionais não verificáveis no código estão assinalados como **A CONFIRMAR**.

---

## 1. Visão geral

### 1.1 Objectivo da aplicação
A aplicação combina dois portais sob uma única base Next.js App Router (`README.md`, `src/lib/empresas.ts`, `src/lib/fatura-config.ts`):
1. **ARKNET Angola (`/`, `/empresa`, `/servicos`, `/projetos`, `/eventos`, `/reclamacoes`, `/privacidade`):** Portal institucional de telecomunicações, internet empresarial, cibersegurança, cloud, cablagem estruturada, portfólio de projectos, academia/eventos e Livro de Reclamações.
2. **Loja J.Matos Tecnologia (`/loja`, `/loja/[id]`, `/loja/carrinho`, `/loja/checkout`, `/loja/favoritos`):** Loja de comércio electrónico de hardware, equipamentos de rede, computadores, impressoras, energia/UPS e consumíveis em Kwanzas (Kz), com checkout integrado com fatura proforma e atendimento por WhatsApp.

### 1.2 Tipos de utilizador e permissões
Confirmado em `src/lib/data-store.ts`, `src/lib/auth-context.tsx`, `src/lib/customer-auth-context.tsx`, `src/middleware.ts`, `src/lib/tickets/admin-auth-guard.ts` e `prisma/schema.prisma`:

| Perfil | Origem / Identificador | O que pode fazer |
| :--- | :--- | :--- |
| **Visitante público** | Sem sessão | Navegar no portal institucional e loja, pesquisar/filtrar produtos, gerir carrinho (`localStorage`) e favoritos (`localStorage`), subscrever newsletter, enviar pedidos de cotação (`ServiceLead`), fazer reservas de produtos em trânsito (`ProductReservation`), submeter tickets no Livro de Reclamações (`/reclamacoes`) e inscrever-se em eventos (`/eventos`). |
| **Cliente autenticado** | Tabela `Customer` / `db.customers`, `role: "customer"` em `arknet_customer_token` | Tudo o que o visitante faz + finalizar compra no `/loja/checkout`, editar perfil e palavra-passe em `/cliente/perfil`, consultar encomendas, imprimir/ver Fatura Proforma e Fatura Comercial (`FaturaJMatos`), consultar propostas de serviço, inscrições em eventos e histórico de reclamações (`/api/customer/tickets`). |
| **Editor** | Tabela `AdminUser` / `db.users`, `role: "editor"` em `arknet_admin_token` | Aceder ao painel `/admin`, gerir catálogo (produtos, categorias, carrossel), encomendas, reservas, clientes, leads, reclamações, newsletter, WhatsApp Bot, projectos, eventos, testemunhos, parceiros e definições. A barra lateral (`src/components/admin/admin-sidebar.tsx`) oculta `/admin/utilizadores` e `/api/admin/backups/restore` exige `role === 'admin'`. *(Nota de segurança na Secção 13: a página `/admin/utilizadores` e `/api/db` não bloqueiam efectivamente o perfil `editor`.)* |
| **Administrador** | Tabela `AdminUser` / `db.users`, `role: "admin"` em `arknet_admin_token` | Acesso total ao backoffice `/admin`, gestão de utilizadores administrativos (`/admin/utilizadores`), criação e restauro de backups (`/api/admin/backups/restore`), exportação/importação da base de dados e relatórios. |
| **Perfis legados de RH** | `ADMINISTRADOR`, `TECNICO_RH`, `FUNCIONARIO` presentes em `prisma/dev.db` e `data/arknet-db.json` | Vestígios históricos na tabela `AdminUser` / `users` (ver Secção 2.4). `src/middleware.ts` ainda aceita `ADMINISTRADOR` em `/admin` e `/api/admin/*`, mas as rotas `/api/admin/*` internas e `requireAdminAuth` em `src/lib/tickets/admin-auth-guard.ts` aceitam apenas `'admin'` e `'editor'`. |

### 1.3 Stack tecnológica completa (versões em `package.json`)
- **Framework Web:** `next` `16.2.1` (App Router, SSR/RSC + Route Handlers; Turbopack em dev e suporte a `--webpack`)
- **Biblioteca UI:** `react` `19.2.4`, `react-dom` `19.2.4`
- **Linguagem:** `typescript` `^5` (`strict: true`, `tsconfig.json`)
- **Estilos & Design System:** `tailwindcss` `^4`, `@tailwindcss/postcss` `^4`, `tw-animate-css` `^1.4.0`, `shadcn` `^4.1.2`, `class-variance-authority` `^0.7.1`, `clsx` `^2.1.1`, `tailwind-merge` `^3.5.0`
- **Primitivas UI & Ícones:** `radix-ui` `^1.4.3`, `@base-ui/react` `^1.3.0`, `lucide-react` `^1.7.0`, `react-icons` `^5.6.0`
- **Animações & Carrossel:** `framer-motion` `^12.38.0`, `embla-carousel-react` `^8.6.0`, `embla-carousel-autoplay` `^8.6.0`
- **Gestão de Estado:** `zustand` `^5.0.12` (`src/lib/cart.ts` com `persist`) + React Context (`AuthProvider`, `CustomerAuthProvider`, `ToastProvider`) + store singleton `DataStoreManager` (`src/lib/data-store.ts`)
- **Base de Dados / ORM:** `prisma` `^6.19.3`, `@prisma/client` `^6.19.3` (SQLite em desenvolvimento/padrão; schema secundário PostgreSQL em `prisma/schema.postgres.prisma`) + camada de persistência JSON síncrona (`data/arknet-db.json`)
- **Email:** `nodemailer` `^9.1.1` (`@types/nodemailer` `^8.0.1`)
- **Validação:** `zod` `^4.6.5`
- **Processamento de Imagem:** `sharp` `^0.35.5` (utilizado no upload de newsletters em `src/app/api/upload/newsletter/route.ts`)
- **HTTP Client:** `axios` `^1.15.0` (listado em `package.json`; chamadas no código usam `fetch` nativo)
- **Testes & Utilitários Dev:** `tsx` `^4.23.13` (`node --test` / `tsx --test`), `puppeteer-core` `^25.16.0` (devDependency), `@types/node` `^20`, `@types/react` `^19`, `@types/react-dom` `^19`

### 1.4 Estrutura de pastas explicada
- `src/app/` — App Router do Next.js:
  - `src/app/main.css` — Tema Tailwind v4, variáveis globais ARKNET e `.tema-jmatos`, animações e regras `@media print` (A4).
  - `src/app/robots.ts` e `src/app/sitemap.ts` — SEO (`robots.txt` e `sitemap.xml`).
  - `src/app/(store)/` — Grupo de rotas que partilha o layout raiz (`src/app/(store)/layout.tsx`), contendo páginas institucionais, loja (`/loja`), área de cliente (`/cliente`), login/registo e backoffice (`/admin`).
  - `src/app/api/` — 30 ficheiros `route.ts` (API REST de autenticação, BD, catálogo, encomendas, reservas, tickets, newsletter, uploads, backups, saúde e WhatsApp).
- `src/middleware.ts` — Middleware global de cabeçalhos de segurança HTTP e protecção Edge das rotas `/admin/*`, `/api/admin/*` e `/api/upload`.
- `src/components/` — Componentes públicos e partilhados:
  - `src/components/loja/` — Cabeçalho, mega-menu, drawer mobile, rodapé, mini-carrinho e carrossel de categorias da loja.
  - `src/components/admin/` — Layout, barra lateral, cabeçalho admin, upload de imagens, slot de newsletter, exportação CSV, modal de confirmação, cartões estatísticos e simulador WhatsApp.
  - `src/components/ui/` — Primitivas UI (`button.tsx`, `sheet.tsx`).
  - `src/components/seo/` — Dados estruturados JSON-LD (`OrganizationJsonLd`, `LocalBusinessJsonLd`, `ServiceJsonLd`, `FaqJsonLd`, `BreadcrumbJsonLd`).
- `src/lib/` — Lógica de negócio, acesso a dados (`data-store.ts`, `server-db.ts`, `prisma.ts`), autenticação (`server-auth.ts`, `edge-auth.ts`, `security-utils.ts`, `rate-limit.ts`), fluxos (`cart.ts`, `wishlist-store.ts`, `backup-service.ts`, `email-service.ts`, `notifications.ts`, `analytics-utils.ts`), subpastas `email/`, `tickets/` e `whatsapp/`.
- `src/assets/` — Imagens e vídeos estáticos (logótipos `icon18.png`, `jmatos.png`, fotos de produtos e actividades).
- `prisma/` — `schema.prisma` (SQLite), `schema.postgres.prisma` (PostgreSQL), base SQLite `prisma/dev.db`, `seed.ts` e migração SQL `migrations/20261029120000_remove_hr_from_arknet_postgres.sql`.
- `data/` — Persistência JSON (`data/arknet-db.json`), configuração de backups (`data/backup-config.json`) e snapshots automáticos/manuais (`data/backups/`).
- `backups/` — Backups gerados pelo script CLI `scripts/backup-db.mjs`.
- `public/uploads/` — Media carregada pelo painel admin e catálogo (~587 ficheiros observados, incluindo subpasta `newsletter/`).
- `scripts/` — Scripts Node.js de manutenção, verificação, backup, limpeza de export estático e actualização de credenciais.
- `tests/` — 5 ficheiros de testes automatizados (`tsx --test`).
- `.github/workflows/main.yml` e `out/` — Pipeline de CI/CD FTP e artefactos de export estático existentes no repositório (`out/.htaccess`).

---

## 2. Páginas e rotas

Todas as páginas encontram-se dentro de `src/app/(store)/`. O layout raiz `src/app/(store)/layout.tsx` envolve a árvore com `AuthProvider`, `CustomerAuthProvider`, `ToastProvider`, `Navbar` e JSON-LD (`OrganizationJsonLd`, `LocalBusinessJsonLd`). O sub-layout `src/app/(store)/loja/layout.tsx` aplica a classe `.tema-jmatos` e substitui a navegação pelo `LojaHeader` + `LojaFooter`.

### 2.1 Rotas públicas e institucionais

| Rota | Ficheiro(s) | Finalidade | Componentes principais | Dados mostrados | Acções possíveis | Login / Permissão |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `/` | `src/app/(store)/page.tsx` | Página inicial institucional ARKNET | `Hero`, `Services`, `Sobre`, `FeaturedProducts`, `PorQueNosEscolher`, `Testimonials`, `QuoteRequest`, `TicketsSection`, `Footer` | Destaques institucionais, serviços, produtos em destaque, testemunhos, métricas, JSON-LD `WebSite` | Navegar para serviços/loja, pedir cotação (`ServiceLead`), abrir ticket/reclamação rápida, subscrever newsletter | Público |
| `/empresa` | `src/app/(store)/empresa/page.tsx`, `empresa-client.tsx` | Sobre a empresa ARKNET e equipa executiva | `Navbar`, `Footer`, `PartnerCarousel` | História, missão, valores, carta de apresentação e `executiveTeam` (`CompanySettings`), parceiros | Leitura, navegação para `/servicos` e `/#contacto` | Público |
| `/servicos` | `src/app/(store)/servicos/page.tsx`, `servicos-client.tsx` | Catálogo de serviços de engenharia & TI + simulador | `ServiceCalculator`, `Services`, `Footer` | Lista de serviços (`mockServices`), planos e preços estimados de rede/cloud/CFTV | Simular orçamento, gerar PDF/impressão, enviar lead (`addLead`) ou enviar especificação para WhatsApp | Público |
| `/servicos/[slug]` | `src/app/(store)/servicos/[slug]/page.tsx`, `service-detail-client.tsx` | Detalhe de cada serviço técnico | `ServiceDetailClient`, `ServiceJsonLd`, `FaqJsonLd`, `BreadcrumbJsonLd` | Características, SLAs, FAQs do serviço seleccionado (`mockServices`) | Pedir proposta, contactar via `wa.me/244935208449` ou `/#contacto` | Público |
| `/projetos` | `src/app/(store)/projetos/page.tsx`, `projetos-client.tsx` | Portfólio de casos de sucesso e actividades diárias | `ProjectsFeaturedCarousel`, `Portfolio`, `Footer` | Projectos (`db.projects`), blog/actividades diárias (`db.dailyActivities`) | Filtrar/consultar projectos, abrir detalhe `/projetos/[slug]`, contacto WhatsApp | Público |
| `/projetos/[slug]` | `src/app/(store)/projetos/[slug]/page.tsx`, `project-detail-client.tsx` | Detalhe de caso de sucesso | `ProjectDetailClient`, `BreadcrumbJsonLd` | Cliente, sector, desafio, solução, resultados, galeria, testemunho | Visualização e navegação | Público |
| `/eventos` | `src/app/(store)/eventos/page.tsx`, `eventos-client.tsx` | Eventos, oficinas e formações ARKNET | `EventosClient`, `Footer` | Lista de eventos (`db.events`), cursos (`db.courses`), vagas/horários | Inscrever-se em evento (`POST /api/db` `register_event` + envio de email `POST /api/events/confirm-registration`) | Público |
| `/reclamacoes` | `src/app/(store)/reclamacoes/page.tsx`, `reclamacoes-client.tsx` | Livro de Reclamações e Pedidos de Informação | `ReclamacoesClient`, `Footer` | Formulário estruturado (tipo, categoria, assunto, mensagem, nº encomenda, consentimento) | Submeter ticket (`POST /api/tickets`), receber código de protocolo (`ARK-AAAA-NNNNNN`) | Público (associa `customerId` se autenticado) |
| `/privacidade` | `src/app/(store)/privacidade/page.tsx` | Política de Privacidade e Tratamento de Dados | `Footer` | Texto legal de privacidade e conformidade | Leitura | Público |
| `/loja` | `src/app/(store)/loja/page.tsx`, `loja-client.tsx` | Catálogo principal da Loja J.Matos | `HeroCarousel`, `LojaHeader`, `ProductCard`, `LojaFooter` | Carrossel hero, barra de confiança, destaques horizontais, grelha completa de produtos e categorias | Pesquisar, filtrar por categoria, ordenar por preço/relevância, adicionar ao carrinho/favoritos, abrir detalhe | Público |
| `/loja/[id]` | `src/app/(store)/loja/[id]/page.tsx`, `product-detail-client.tsx` | Ficha completa de produto e variantes | `ProductDetailPageClient`, `ProductCard`, `ReserveProductModal`, `BreadcrumbJsonLd` | Galeria, selector de variantes (cor com hex, RAM, armazenamento, etc.), preço Kz, SKU, stock, tabs (Visão Geral, Ficha Técnica, Embalagem, Garantia, Envios), relacionados | Adicionar ao carrinho, comprar já (checkout), reservar produto sem stock, encomendar por WhatsApp, gerar cotação proforma modal, favoritar, partilhar | Público |
| `/loja/carrinho` | `src/app/(store)/loja/carrinho/page.tsx` | Carrinho de compras | `useCart`, `useCustomerAuth` | Itens seleccionados, variantes, quantidades, preços unitários e subtotais | Alterar quantidades, remover item, limpar carrinho, avançar para checkout (exige login) | Público (avançar exige login de cliente) |
| `/loja/favoritos` | `src/app/(store)/loja/favoritos/page.tsx`, `favoritos-client.tsx` | Lista de desejos / favoritos | `useWishlist`, `ProductCard` | Produtos guardados em `localStorage` (`arknet_wishlist_items_v1`) | Ver, adicionar ao carrinho, remover dos favoritos | Público |
| `/sitemap.xml` | `src/app/sitemap.ts` | Sitemap dinâmico SEO | `MetadataRoute.Sitemap` | Rotas estáticas + `/servicos/[slug]` + `/projetos/[slug]` + `/loja/[id]` | Indexação por motores de busca | Público |
| `/robots.txt` | `src/app/robots.ts` | Regras de rastreamento SEO | `MetadataRoute.Robots` | Permite público; bloqueia `/admin`, `/cliente`, `/api`, `/login`, `/registo`, `/loja/checkout` | Indexação por crawlers | Público |
| *(404)* | `src/app/(store)/not-found.tsx` | Página de erro 404 | `NotFound` | Mensagem de página não encontrada e atalhos de retorno | Voltar ao início ou à loja | Público |

### 2.2 Rotas de autenticação e área privada do cliente

| Rota | Ficheiro(s) | Finalidade | Componentes principais | Dados mostrados | Acções possíveis | Login / Permissão |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `/login` | `src/app/(store)/login/page.tsx` | Centro de Autenticação Unificado (Cliente, Admin, Registo e Recuperação) | `UnifiedLoginForm` (`useAuth`, `useCustomerAuth`) | Separadores: Entrar, Criar Conta Cliente, Recuperar Palavra-passe (3 passos) | Login unificado (detecta `@arknet.ao`, `@arknet.co.ao`, `arknet133@gmail.com` como admin com fallback), registo de cliente (`POST /api/auth/session`), recuperação por código de 6 dígitos (`POST /api/auth/recovery`) | Público |
| `/registo` | `src/app/(store)/registo/page.tsx` | Redireccionamento para registo | `RegistoRedirectPage` | Spinner de redireccionamento | Redirecciona (`router.replace`) para `/login?tab=registo` | Público |
| `/cliente/registo` | `src/app/(store)/cliente/registo/page.tsx` | Formulário dedicado de registo de cliente | `useCustomerAuth` | Formulário (nome, email, senha, telefone, empresa, NIF, morada, cidade) | Criar conta de cliente via `customerRegister()` | Público |
| `/cliente/login` | `src/app/(store)/cliente/login/page.tsx` | Redireccionamento de login de cliente | `ClienteLoginRedirect` | Spinner | Redirecciona (`router.replace`) para `/login` | Público |
| `/loja/checkout` | `src/app/(store)/loja/checkout/page.tsx` | Finalização de encomenda e emissão de Proforma | `CheckoutContent`, `useCart`, `useCustomerAuth` | Formulário cliente/faturação, método de entrega, método de pagamento, resumo itens/IVA 14%, coordenadas bancárias | Registar pedido (`dataStore.addOrder` → `POST /api/db` `create_order`), enviar comprovativo via WhatsApp, acompanhar no perfil | **Exige Cliente autenticado** (`!customer` bloqueia UI e envia para `/login?redirect=/loja/checkout`) |
| `/cliente/perfil` | `src/app/(store)/cliente/perfil/page.tsx` | Portal / Área do Cliente | `FaturaJMatos`, `PropostaServicoArknet`, `useCustomerAuth` | Separadores: `perfil` (dados cadastrais), `pedidos` (encomendas + faturas), `reclamacoes` (`/api/customer/tickets`), `servicos` (leads + propostas), `eventos` (inscrições + QR/ticket), `seguranca` (alteração de senha + sessões simuladas) | Actualizar dados de perfil, alterar senha (`POST /api/auth/session`), abrir/imprimir Fatura Proforma ou Comercial (`FaturaJMatos`) e Proposta de Serviço, enviar comprovativo WhatsApp, terminar sessão | **Exige Cliente autenticado** (verifica `customer` no cliente) |

### 2.3 Rotas do painel de administração (`/admin/*`)
Ver detalhamento completo por módulo na **Secção 5**. Todas as rotas sob `/admin` (excepto `/admin/login`) estão protegidas por `src/middleware.ts` (cookie `arknet_admin_token`) e pelo wrapper `src/components/admin/admin-layout.tsx`:
- `/admin/login` (`src/app/(store)/admin/login/page.tsx`): redirecciona para `/login`.
- `/admin`, `/admin/relatorios`, `/admin/produtos`, `/admin/categorias`, `/admin/carrossel`, `/admin/pedidos`, `/admin/reservas`, `/admin/clientes`, `/admin/leads`, `/admin/reclamacoes`, `/admin/reclamacoes/[id]`, `/admin/newsletter`, `/admin/whatsapp`, `/admin/projetos`, `/admin/eventos`, `/admin/testemunhos`, `/admin/parceiros`, `/admin/definicoes`, `/admin/utilizadores`.

### 2.4 Módulo de Recursos Humanos (RH) — Estado actual
- **Não existem rotas ou páginas `/rh` nem endpoints `/api/rh/*` no repositório actual** (confirmado pela listagem de `src/app/` e `git grep`).
- Conforme confirmado em `prisma/migrations/20261029120000_remove_hr_from_arknet_postgres.sql`, as 32 tabelas de RH (`HrEmployee`, `HrPayrollPeriod`, `HrPayslip`, `HrTimesheet`, `HrLeaveRequest`, etc.) e a coluna `AdminUser.mustChangePassword` foram removidas da base da ARKNET para um sistema separado.
- **Vestígios remanescentes:**
  1. Em `prisma/dev.db` e `data/arknet-db.json` ainda existem utilizadores com `role`: `"ADMINISTRADOR"`, `"TECNICO_RH"` e `"FUNCIONARIO"` (ex.: `admin.rh@arknet.co.ao`, `tecnico.rh@arknet.co.ao`, `colaborador@arknet.co.ao`, `admin.rh@jmatos.co.ao`, `tecnico.rh@jmatos.co.ao`, `colaborador@jmatos.co.ao`).
  2. Em `.env.example` e `.env` ainda constam variáveis `HR_STORAGE_PATH`, `CRON_SECRET`, `HR_WHATSAPP_ENABLED`, `HR_ADMIN_INITIAL_PASSWORD`, `HR_TECH_INITIAL_PASSWORD` e `HR_EMPLOYEE_INITIAL_PASSWORD`.
  3. Em `src/middleware.ts`, `canAccessStore` ainda inclui `roleUpper === 'ADMINISTRADOR'`.
  4. Em `data/arknet-db.json` (`user-admin`) ainda aparecem campos JSON legados como `mustChangePassword` e `hrEmployee: null`.

---

## 3. Catálogo e produtos

### 3.1 Modelo de dados e armazenamento
Os produtos são definidos pela interface `StoreProduct` (`src/lib/data-store.ts`), persistidos em SQLite/PostgreSQL via Prisma (`prisma/schema.prisma`: `Product`, `ProductCategory`, `ProductOption`, `ProductOptionValue`, `ProductVariant`, `ProductVariantOption`) e espelhados no ficheiro `data/arknet-db.json` (actualmente **134 produtos** e **22 categorias** no JSON local). No browser, `DataStoreManager` (`src/lib/data-store.ts`) mantém cache em memória e em `localStorage` após sincronizar com `/api/products` ou `/api/db`.

**Campos principais de `StoreProduct` (`src/lib/data-store.ts`, `prisma/schema.prisma`):**
- Identificação: `id`, `name`, `slug` (único, opcional), `sku`, `brand` (marca opcional), `category`, `categoryId`.
- Conteúdo comercial: `description`, `applications` (cenários de utilização), `warranty` (padrão `"12 Meses"`), `warrantyDetails`, `technicalSpecs` (`Array<{ label: string; value: string }>`), `packageContents` (`string[]`), `baseSpecs` (JSON).
- Preço & Inventário: `price` (`Float?` — `null` significa **Sob Consulta**), `inStock` (`Boolean`), `quantity` (`Int`), `minStockAlert` (`number`, default `5` em métricas do admin), `featured` (`Boolean`).
- Media: `image` (`string`), `images` (`string[]` serializado em JSON no Prisma).
- Variantes e Opções: `options` (`ProductOption[]` ex.: Cor com `hex`, RAM, Armazenamento, Conectividade) e `variants` (`ProductVariant[]` com `id`, `sku` único, `price`, `stock`, `images`, `specs`, `active`, `order`, `options`).
- Metadados: `createdAt`, `updatedAt`.

### 3.2 Criação, edição, remoção, importação e recuperação
- **Painel Admin (`/admin/produtos`, `src/app/(store)/admin/produtos/page.tsx`):**
  - **Adicionar / Editar:** Formulário modal completo que permite definir dados gerais, preço, quantidade em stock, garantia, ficha técnica (`technicalSpecs`), itens da caixa (`packageContents`), aplicações, galeria de imagens (`ImageUpload` → `POST /api/upload`), atributos (`options`, com detecção automática de cores via `guessColorHex` em `src/lib/color-utils.ts`) e matriz de variantes (`variants` com SKU, preço e stock individuais). Grava via `dataStore.addProductAsync()` (`POST /api/products`) e `dataStore.updateProductAsync()` (`PUT /api/products/[id]`), que por sua vez invocam `saveProductServerAsync` (`src/lib/server-db.ts`) sincronizando Prisma (com transacção nas variantes) e `data/arknet-db.json`.
  - **Remover:** `dataStore.deleteProductAsync(id)` → `DELETE /api/products/[id]` → `deleteProductServerAsync` (desvincula ou preserva histórico e remove do Prisma + JSON).
- **Importação / Recuperação de catálogo:**
  - Não existe importador CSV/Excel de produtos na UI de `/admin/produtos`.
  - Existe importação/restauro integral da base de dados JSON em `/admin/definicoes` (`importDatabaseJson` via `POST /api/db` ou `/api/admin/backups/restore`).
  - Existe um mecanismo dedicado de **recuperação de produtos órfãos a partir de fotos em `public/uploads/`**:
    - Endpoint `GET / POST /api/products/recover` (`src/app/api/products/recover/route.ts`) e script CLI `scripts/recover-products.mjs`. Varre `public/uploads/` à procura de ficheiros com timestamp `> 1789800000000` sem produto associado em `arknet-db.json` e cria produtos rascunho automaticamente inferindo categoria pelo nome do ficheiro.
  - Existem ainda ficheiros estáticos legados de catálogo em `src/lib/precos.ts` (tabela de preços por nome), `src/lib/produtos-catalogo.ts` e `src/lib/produto-imagens-restantes.ts`, consumidos em `src/lib/mock-data.ts` para `INITIAL_DB`.

### 3.3 Imagens e optimização
- **Armazenamento:** Imagens enviadas pelo administrador são guardadas em disco local na pasta `public/uploads/` (actualmente ~587 ficheiros observados) via `POST /api/upload` (`src/app/api/upload/route.ts`) com nome `<nome-sanitizado>-<timestamp>.<ext>` (limite 10 MB para imagens/PDF e 50 MB para vídeo). Imagens exclusivas de newsletter vão para `public/uploads/newsletter/` via `POST /api/upload/newsletter`. Imagens estáticas da marca ficam em `src/assets/`.
- **Optimização:** Em `next.config.ts`, `images.unoptimized` está definido como **`true`** (desactivando a optimização dinâmica `next/image` no servidor para suportar qualquer host HTTP/HTTPS e exportação). Em `src/components/product-card.tsx` e `product-detail-client.tsx`, as fotos usam `<img>` nativo sem redimensionamento automático. A única biblioteca de optimização activa é o **`sharp`** (`^0.35.5`) exclusivamente na rota `POST /api/upload/newsletter` (`src/app/api/upload/newsletter/route.ts`), que redimensiona e converte imagens de newsletter para JPEG/PNG/WebP.

### 3.4 Pesquisa, filtros, ordenação e paginação
Confirmado em `src/app/(store)/loja/loja-client.tsx` e `src/components/loja/loja-header.tsx`:
- **Pesquisa:** Campo de pesquisa no `LojaHeader` (redirecciona para `/loja?q=...`) e barra de pesquisa em `loja-client.tsx`. Pesquisa *client-side* em `name`, `description`, `brand`, `sku`, `variants[].sku` e `variants[].options[].value`.
- **Filtros:** Filtro por categoria (sidebar desktop, select na toolbar, painel mobile expansível e carrossel/mega-menu no cabeçalho), utilizando correspondência flexível/sinónimos (`isCategoryMatch`) e ocultando categorias vazias quando `hideWhenEmpty === true`.
- **Ordenação:** 3 opções em `loja-client.tsx`: `relevance` (ordem original), `price-asc` (menor preço efectivo considerando menor preço das variantes) e `price-desc` (maior preço efectivo).
- **Paginação:** **Não existe paginação** na grelha de `/loja` — todos os produtos filtrados (`sortedProducts`) são renderizados de uma só vez.

### 3.5 Preços, moeda (Kz), promoções e produtos sem stock
- **Preços e moeda:** Implementado em `src/lib/format-produto-price.ts` (`formatProdutoPrice` e `formatLinhaPreco`). Valores numéricos positivos são formatados com `toLocaleString('pt-AO', { style: 'currency', currency: 'AOA' })` substituindo `'AOA'` por `'Kz'`. Valores `null`, `undefined`, `NaN` ou `<= 0` devolvem `"Sob Consulta"`. Em `ProductCard` e `product-detail-client.tsx`, se o produto tiver variantes com preços distintos, apresenta *"Desde <preço mínimo>"* no card e o preço exacto da variante seleccionada na página de detalhe.
- **Promoções / Descontos:** **Não existe** suporte no modelo de dados (`Product` / `ProductVariant`) para preço promocional, preço anterior (`oldPrice`), percentagem de desconto ou cupões (`git grep` confirmou ausência no catálogo e checkout).
- **Produtos sem stock:** Um produto/variante é considerado esgotado (`isOutOfStock`) quando `inStock === false`, `quantity === 0` ou (na variante) `stock <= 0 || !active` (`src/components/product-card.tsx`, `product-detail-client.tsx`). Nesses casos:
  - O badge mostra **"Em Trânsito"** (azul céu) em vez de "Disponível em Stock".
  - O botão de compra é substituído por **"Reservar"** / **"Fazer Reserva Desta Configuração (Prioridade)"**, que abre `ReserveProductModal` (`src/components/reserve-product-modal.tsx`).

---

## 4. Fluxos de compra

### 4.1 Carrinho de compras (`src/lib/cart.ts`, `/loja/carrinho`, `src/components/loja/loja-mini-cart.tsx`)
1. **Acção do cliente:** Clica em "Adicionar ao Carrinho" no `ProductCard` (produto simples) ou em `product-detail-client.tsx` (com variante e quantidade escolhidas).
2. **Resposta do sistema:** `useCart().addItem()` (`src/lib/cart.ts`, store Zustand persistida em `localStorage` com a chave confirmada no middleware `persist`) gera `id` composto (`${product.id}` ou `${product.id}_${variant.id}`), calcula `effectivePrice` (preço da variante ou do produto base), actualiza `items`, `itemCount` e `total` (que fica `null` se algum item for "Sob Consulta").
3. **Visualização:** `LojaMiniCart` (drawer lateral) e `/loja/carrinho` permitem ajustar quantidades (`updateQuantity`), remover artigos (`removeItem`) ou esvaziar (`clearCart`). Ao clicar em "Finalizar Compra", verifica `customer` (`useCustomerAuth`): se não autenticado, redirecciona para `/login?redirect=/loja/checkout`.

### 4.2 Checkout e criação de encomenda (`/loja/checkout`, `src/app/(store)/loja/checkout/page.tsx`)
1. **Pré-condição:** Bloqueado se `!customer`; exige login ou criação de conta em `/login`. Os dados do cliente autenticado pré-preenchem nome, email, telefone, empresa, NIF, cidade e morada.
2. **Seleção do cliente:**
   - **Entrega (`deliveryMethod`):** `entrega_luanda`, `levantamento_sede` ou `interprovincial`.
   - **Pagamento (`paymentMethod`):** `transferencia` (Transferência / MCX Express), `referencia_mc` (Referência Multicaixa GPO), `proforma_30d` (B2B a 30 dias) ou `levantamento_tpa` (TPA no balcão).
   - **Notas:** Campo opcional de observações.
3. **Submissão e persistência:** `handleCheckoutSubmit` invoca `dataStore.addOrder(...)` (`src/lib/data-store.ts`), que cria o registo local com `orderNumber` (formato `PED-AAAA-XXXX`), `status: 'novo'`, `botStatus: 'bot_active'` e envia `POST /api/db` com `{ action: 'create_order', order }`.
4. **Backend (`src/app/api/db/route.ts` → `appendServerOrderAsync` em `src/lib/server-db.ts`):**
   - Aplica rate limit (`10` pedidos / `60s` por IP).
   - Grava `StoreOrder` e `StoreOrderItem` no Prisma e em `data/arknet-db.json`.
   - Dispara notificação assíncrona `notifyNewOrder(order)` (`src/lib/notifications.ts`) por SMTP para o email do cliente e para o email comercial (`SMTP_USER`).
5. **Ecrã de confirmação:** Limpa o carrinho (`clearCart()`), mostra resumo da encomenda, cálculo de IVA 14% incluído, coordenadas bancárias (BAI, BFA, BIC) e botões **"Abrir no WhatsApp & Enviar Comprovativo"**, **"Acompanhar no Meu Perfil"** (`/cliente/perfil`) e **"Imprimir"**.

### 4.3 Compra directa por WhatsApp e Bot "Domingas Manuel"
- **Botões directos no site:** Presentes em `product-detail-client.tsx` (`Encomendar via WhatsApp`), `LojaHeader`, `LojaMegaMenu`, `LojaMobileDrawer`, `checkout/page.tsx`, `cliente/perfil/page.tsx` e `ReserveProductModal`. Abrem `https://wa.me/244935208449?text=...` com mensagem pré-preenchida (nome do produto/variante/SKU ou nº do pedido `#PED-...`).
- **Processamento automatizado (Meta Cloud API + Máquina de Estados):**
  - Quando uma mensagem entra em `POST /api/whatsapp/webhook` (`src/app/api/whatsapp/webhook/route.ts`) ou pelo simulador (`/api/whatsapp/simulate`), é encaminhada para `processIncomingWhatsAppMessage` (`src/lib/whatsapp/state-machine.ts`).
  - Se não houver pedido associado, o motor conversacional **Domingas Manuel** (`src/lib/whatsapp/domingas-engine.ts`) identifica saudações, nomes próprios, perguntas sobre produtos/preços do catálogo e horários (08h–17h Luanda), mantendo contexto na `sessionStore` em memória.
  - Se identificar um pedido (regex `#PED-AAAA-XXXX` ou pelo telefone do cliente), envia resumo e instruções de pagamento (`src/lib/whatsapp/templates.ts`); ao receber imagem/PDF, grava `receiptUrl`/`receiptFilename` como comprovativo e encaminha para validação financeira; um operador em `/admin/pedidos` pode aprovar com 1 clique (`confirmOrderPayment` + `POST /api/whatsapp/send`), mudando o pedido para `fechado` (`confirmedAt` preenchido).

### 4.4 Pagamentos, Proforma e Fatura Comercial
- **Gateway de pagamento:** **Não existe** integração automática de pagamento online (não há webhook Multicaixa Express GPO automático, Stripe ou AppyPay — a opção `referencia_mc` apenas regista a escolha no formulário para processamento manual/WhatsApp).
- **Faturação (`src/components/fatura-jmatos.tsx`, `src/lib/fatura-config.ts`):**
  - Acessível em `/cliente/perfil` (tab `pedidos`) e `/admin/pedidos`.
  - Se `order.status !== 'fechado'`, emite **Fatura Proforma (`FP JM2024/...`)**.
  - Se `order.status === 'fechado'`, emite **Fatura Comercial (`FT JM2024/...`)** com base tributável e desdobramento de **IVA 14%** (Regime Geral), dados fiscais J.MATOS TECNOLOGIA, LDA (NIF `5412398760`) e impressão/PDF via `@media print`.
  - *(Atenção: os IBANs em `src/lib/fatura-config.ts` e `src/lib/whatsapp/templates.ts` contêm sequências como `1234 5678 9012 3` — marcados na Secção 14 como **A CONFIRMAR**.)*

### 4.5 Fluxo de reserva de produto sem stock (`src/components/reserve-product-modal.tsx`)
1. Em produtos esgotados/em trânsito, o cliente preenche quantidade, nome, email, telefone, empresa e notas.
2. `dataStore.addReservation` gera `RES-...` (`status: 'pendente'`) e envia `POST /api/db` (`action: 'create_reservation'`), persistido em `ProductReservation` (Prisma) e JSON.
3. Oferece link directo WhatsApp para acompanhar a chegada do lote e fica gerível no backoffice `/admin/reservas`.

---

## 5. Painel de administração

Gerido pelo wrapper `AdminLayoutWrapper` (`src/components/admin/admin-layout.tsx`) e navegação `AdminSidebar` (`src/components/admin/admin-sidebar.tsx`).

| Módulo | Rota | Ficheiro | O que gere | Acções e Endpoints / Store | Permissão na UI / Backend |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Visão Geral** | `/admin` | `src/app/(store)/admin/page.tsx` | Métricas globais (produtos, stock baixo, encomendas, leads, subscritores, eventos, reservas) e procura de produtos em trânsito | `dataStore.syncWithServer()` (`GET /api/db`) | `admin` / `editor` |
| **Relatórios & Analytics** | `/admin/relatorios` | `src/app/(store)/admin/relatorios/page.tsx` | Séries temporais, facturação, encomendas e leads por período (`calculateAnalytics` em `src/lib/analytics-utils.ts`), modo documento executivo imprimível e exportação CSV | `exportAnalyticsToCsv`, `dataStore.syncWithServer()` | `admin` / `editor` |
| **Produtos** | `/admin/produtos` | `src/app/(store)/admin/produtos/page.tsx` | Catálogo completo, variantes, opções (cores/RAM/SSD), preços, stock, garantia, ficha técnica e media | `addProductAsync`, `updateProductAsync`, `deleteProductAsync` (`/api/products`, `/api/products/[id]`, `/api/upload`) | `admin` / `editor` |
| **Categorias** | `/admin/categorias` | `src/app/(store)/admin/categorias/page.tsx` | Categorias da loja, ícones Lucide, ordem de exibição e flag `hideWhenEmpty` | `addCategory`, `updateCategory`, `deleteCategory` (`POST /api/db`) | `admin` / `editor` |
| **Carrossel da Loja** | `/admin/carrossel` | `src/app/(store)/admin/carrossel/page.tsx` | Slides do `HeroCarousel` em `/loja` (`settings.carouselSlides`: imagens, vídeos, títulos, CTAs) | `updateSettings` (`POST /api/db`, `/api/upload`) | `admin` / `editor` |
| **Pedidos e Cotações** | `/admin/pedidos` | `src/app/(store)/admin/pedidos/page.tsx` | Encomendas, estados (`novo`, `em_contacto`, `fechado`, `cancelado`), histórico WhatsApp, comprovativos, fatura `FaturaJMatos` e exportação CSV | `confirmOrderPayment`, `addWhatsAppMessage`, `POST /api/whatsapp/send`, `DELETE /api/admin/orders/[id]` (via `deleteOrder`), `WhatsAppSimulatorModal` | `admin` / `editor` |
| **Reservas** | `/admin/reservas` | `src/app/(store)/admin/reservas/page.tsx` | Reservas de equipamentos em trânsito (`pendente`, `em_contacto`, `confirmada`, `notificado`, `cancelada`) e contacto WhatsApp | `updateReservationAsync`, `deleteReservationAsync` (`PATCH`/`DELETE /api/reservations/[id]`) | `admin` / `editor` |
| **Clientes** | `/admin/clientes` | `src/app/(store)/admin/clientes/page.tsx` | Contas `Customer` (dados empresariais, NIF, cidade, estado `active`/`inactive`, notas) | `addCustomer`, `updateCustomer`, `deleteCustomer` (`POST /api/db`) | `admin` / `editor` |
| **Pedidos de Serviço (Leads)** | `/admin/leads` | `src/app/(store)/admin/leads/page.tsx` | Pedidos de cotação e simulações vindas do site (`ServiceLead`: `novo`, `contactado`, `convertido`, `arquivado`) | `updateLeadStatus`, `deleteLead`, botão `wa.me` (`POST /api/db`) | `admin` / `editor` |
| **Reclamações & Apoio** | `/admin/reclamacoes` e `/admin/reclamacoes/[id]` | `src/app/(store)/admin/reclamacoes/page.tsx`, `[id]/page.tsx` | Tickets (`RECLAMACAO` / `INFORMACAO`), prioridade, notas internas, resposta ao cliente por Email/WhatsApp, anonimização e exportação CSV | `GET /api/admin/tickets`, `GET`/`PATCH`/`DELETE /api/admin/tickets/[id]`, `POST .../notes`, `POST .../reply`, `GET .../export` | `admin` / `editor` |
| **Newsletter** | `/admin/newsletter` | `src/app/(store)/admin/newsletter/page.tsx` | Subscritores (importação em lote/CSV, activar/desactivar), compositor visual editorial com 3 produtos e slots de imagem CID, histórico de campanhas | `/api/newsletter/subscribers`, `/api/newsletter/send`, `/api/upload/newsletter`, `/api/products`, `exportToCSV` | `admin` / `editor` |
| **Bot WhatsApp (Domingas)** | `/admin/whatsapp` | `src/app/(store)/admin/whatsapp/page.tsx` | Configuração do assistente, regras de atendimento e simulador interactivo local da Domingas Manuel | `generateDomingasResponse`, `updateSettings` (`POST /api/db`) | `admin` / `editor` |
| **Projectos e Portfólio** | `/admin/projetos` | `src/app/(store)/admin/projetos/page.tsx` | Gestão de casos de sucesso (`Project`) e actividades diárias/notícias (`DailyActivity`) | `addProject`, `updateProject`, `updateDailyActivity`, `persistNow` (`POST /api/db`) | `admin` / `editor` |
| **Eventos e Oficinas** | `/admin/eventos` | `src/app/(store)/admin/eventos/page.tsx` | Gestão de eventos (`Event`) e inscrições de participantes (`EventRegistration`), emissão de código de bilhete e notificação por email | `addEvent`, `updateEvent`, `deleteEvent`, `deleteEventRegistration`, `POST /api/events/confirm-registration` | `admin` / `editor` |
| **Testemunhos** | `/admin/testemunhos` | `src/app/(store)/admin/testemunhos/page.tsx` | Depoimentos de clientes exibidos na home | `addTestimonial`, `updateTestimonial`, `deleteTestimonial` (`POST /api/db`) | `admin` / `editor` |
| **Parceiros e Clientes** | `/admin/parceiros` | `src/app/(store)/admin/parceiros/page.tsx` | Logótipos e links de parceiros tecnológicos | `addPartner`, `updatePartner`, `deletePartner` (`POST /api/db`) | `admin` / `editor` |
| **Definições Gerais & Backups** | `/admin/definicoes` | `src/app/(store)/admin/definicoes/page.tsx` | Contactos oficiais, texto institucional, carta de apresentação, equipa executiva, backups automáticos/manuais no servidor, download e restauro JSON | `updateSettings`, `exportDatabaseJson`, `importDatabaseJson`, `resetToDefaults`, `GET`/`POST`/`DELETE /api/admin/backups`, `/api/admin/backups/config`, `/api/admin/backups/download/[filename]`, `POST /api/admin/backups/restore` | `admin` / `editor` (restauro de backup no servidor exige `role === 'admin'`) |
| **Utilizadores** | `/admin/utilizadores` | `src/app/(store)/admin/utilizadores/page.tsx` | Contas `AdminUser` (criar, editar role/estado, redefinir senha no JSON store, eliminar) | `addUser`, `updateUser`, `deleteUser` (`POST /api/db`) | Marcado `adminOnly: true` apenas na sidebar (ver Secção 13) |

---

## 6. API e backend

### 6.1 Inventário completo de Endpoints (`src/app/api/`)

| Rota | Método(s) | Ficheiro | Parâmetros / Corpo | Resposta & Erros | Autenticação / Segurança |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/api/health` | `GET` | `src/app/api/health/route.ts` | — | `200` (`healthy`) / `503` (`unhealthy`) com latência Prisma, estado JSON fallback, flags `hasSecretConfigured` e `smtp.isConfigured` | Público (`force-dynamic`, `no-store`) |
| `/api/auth/session` | `GET`, `POST`, `DELETE` | `src/app/api/auth/session/route.ts` | `POST`: `action` (`login`, `register`, `change-password`), email, password, etc. | `200`/`400`/`401`/`409`/`429`/`500`; emite cookies `HttpOnly` (`arknet_admin_token` / `arknet_customer_token`) + `token` | Público para login/registo; sessão para `GET` e `change-password`; rate-limit de 5 tentativas/15min em memória no login |
| `/api/auth/recovery` | `POST` | `src/app/api/auth/recovery/route.ts` | `action`: `send` / `verify` / `reset`, `email`, `code`, `password` | `200`/`400`/`429`/`503`; código 6 dígitos SHA-256 com TTL 15min, máx 5 envios e 5 tentativas; actualiza Prisma + JSON | Público (funciona para `Customer` e `AdminUser`) |
| `/api/db` | `GET`, `POST` | `src/app/api/db/route.ts` | `POST`: `action` público (`create_order`, `create_lead`, `create_reservation`, `subscribe_newsletter`, `register_event`, `register_customer`, `create_application`) ou payload admin (`reset`, `db`) | `GET`: BD sanitizada para visitantes ou completa (sem hashes) para admins. `POST`: `200`/`201`/`400`/`401`/`409`/`429`/`500` | `GET`: opcional (`getAdminPayload`). `POST`: público nas 7 acções granulares (rate limit apenas em `create_order` e `create_lead`); `admin`/`editor` nas restantes |
| `/api/products` | `GET`, `POST` | `src/app/api/products/route.ts` | `POST`: `StoreProduct` JSON (`name` obrigatório) | `200` lista produtos / `201` produto criado / `400`/`401`/`500` | `GET`: Público. `POST`: `admin` ou `editor` |
| `/api/products/[id]` | `GET`, `PUT`, `DELETE` | `src/app/api/products/[id]/route.ts` | Param `id`; `PUT`: campos `StoreProduct` | `200`/`400`/`401`/`404`/`500` | `GET`: Público. `PUT`/`DELETE`: `admin` ou `editor` |
| `/api/products/recover` | `GET`, `POST` | `src/app/api/products/recover/route.ts` | `POST`: `{ files?: string[] }` | Lista ou cria produtos para fotos órfãs em `public/uploads/` | **`GET`: Sem autenticação**; `POST`: `admin` ou `editor` |
| `/api/reservations/[id]` | `GET`, `PATCH`, `DELETE` | `src/app/api/reservations/[id]/route.ts` | Param `id`; `PATCH`: actualizações da reserva | `200`/`400`/`401`/`404`/`500` | **`GET`: Sem autenticação**; `PATCH`/`DELETE`: `admin` ou `editor` |
| `/api/admin/orders/[id]` | `DELETE` | `src/app/api/admin/orders/[id]/route.ts` | Param `id` | `200` / `404` / `500` | `requireAdminAuth` (`admin`/`editor`) + middleware |
| `/api/tickets` | `POST` | `src/app/api/tickets/route.ts` | Body validado por `publicTicketSubmissionSchema` (Zod) | `201` com `protocol` / `400` / `429` / `500` | Público; rate-limit 1/min e 5/hora por `ipHash`, honeypot `website_url_hp` e tempo mínimo |
| `/api/customer/tickets` | `GET` | `src/app/api/customer/tickets/route.ts` | Cookie `arknet_customer_token` | `200` tickets do cliente + `replies` / `401` / `500` | Cliente autenticado (`role === 'customer'`) |
| `/api/admin/tickets` | `GET` | `src/app/api/admin/tickets/route.ts` | Query: `type`, `status`, `category`, `priority`, `q`, `startDate`, `endDate`, `page`, `limit` | `200` tickets + `stats` + paginação / `401` / `403` / `500` | `requireAdminAuth` + middleware |
| `/api/admin/tickets/[id]` | `GET`, `PATCH`, `DELETE` | `src/app/api/admin/tickets/[id]/route.ts` | Param `id`; `PATCH` (`status`, `priority`); `DELETE` (`?anonymize=true`) | `200`/`400`/`404`/`500`; `GET` muda automaticamente `NOVO` → `EM_ANALISE` | `requireAdminAuth` + middleware |
| `/api/admin/tickets/[id]/notes` | `POST` | `src/app/api/admin/tickets/[id]/notes/route.ts` | Param `id`; `{ content }` | `201` nota interna / `400` / `500` | `requireAdminAuth` + middleware |
| `/api/admin/tickets/[id]/reply` | `POST` | `src/app/api/admin/tickets/[id]/reply/route.ts` | Param `id`; `{ content, channel, sendWhatsAppCopy }` | `201` resposta enviada / `400` / `500` | `requireAdminAuth` + middleware |
| `/api/admin/tickets/export` | `GET` | `src/app/api/admin/tickets/export/route.ts` | Filtros opcionais via query | `200` CSV (`;` + BOM UTF-8, até 1000 registos) | `requireAdminAuth` + middleware |
| `/api/events/confirm-registration` | `POST` | `src/app/api/events/confirm-registration/route.ts` | `{ participantName, participantEmail, eventTitle, eventDate, eventTime, eventLocation, eventFormat, status }` | `200` / `400` / `500` | **Sem autenticação no código actual** |
| `/api/newsletter/subscribe` | `POST` | `src/app/api/newsletter/subscribe/route.ts` | `{ email }` | `200` subscritor + email de boas-vindas / `400` / `429` / `500` | Público; rate-limit 5 pedidos/60s por IP |
| `/api/newsletter/subscribers` | `GET`, `POST`, `PATCH`, `DELETE` | `src/app/api/newsletter/subscribers/route.ts` | `POST`: `email` ou `emails[]` + `sendWelcome`; `PATCH`: `{ id, status }`; `DELETE`: `?id=` | `200` / `400` / `401` / `500` | **`GET` e `POST`: sem autenticação** (`getAdminPayload` definido mas não chamado); `PATCH` e `DELETE`: `admin`/`editor` |
| `/api/newsletter/send` | `POST`, `GET` | `src/app/api/newsletter/send/route.ts` | `POST`: `subject`, `htmlBody`, banners, `featuredProducts`, `testEmail` | `200` stats de envio (delay 1.5s entre emails) ou histórico (`GET`) / `400` / `401` / `500` | `admin` ou `editor` |
| `/api/upload` | `POST`, `GET` | `src/app/api/upload/route.ts` | `POST`: `multipart/form-data` (`file`) ou JSON Base64 (`dataUrl`, `filename`) | `200` `{ url, fileName, size }` ou lista de ficheiros em `public/uploads/` / `400` / `500` | Protegido apenas em `src/middleware.ts` (`pathname === '/api/upload'`) |
| `/api/upload/newsletter` | `POST` | `src/app/api/upload/newsletter/route.ts` | `multipart/form-data` (`file`, `slot`); máx 2 MB; valida magic bytes JPEG/PNG/WebP e processa com `sharp` | `200` `{ url, relativeUrl, slot, size, width, height }` / `400` / `401` / `500` | `isAuthorized` (`admin`/`editor`) interno |
| `/api/admin/backup` | `GET` | `src/app/api/admin/backup/route.ts` | — | `200` download JSON com cabeçalho `Content-Disposition` | `admin`/`editor` + middleware |
| `/api/admin/backups` | `GET`, `POST`, `DELETE` | `src/app/api/admin/backups/route.ts` | `POST`: `{ trigger }`; `DELETE`: `?filename=` | Lista (dispara `checkAndRunScheduledBackup`), cria ou apaga ficheiros em `data/backups/` | `admin`/`editor` + middleware |
| `/api/admin/backups/config` | `GET`, `POST` | `src/app/api/admin/backups/config/route.ts` | `POST`: `BackupConfig` (`enabled`, `frequency`, `maxBackups`, `autoClean`) | `200` / `401` / `500` em `data/backup-config.json` | `admin`/`editor` + middleware |
| `/api/admin/backups/download/[filename]` | `GET` | `src/app/api/admin/backups/download/[filename]/route.ts` | Param `filename` | Download JSON do backup / `404` | `admin`/`editor` + middleware |
| `/api/admin/backups/restore` | `POST` | `src/app/api/admin/backups/restore/route.ts` | `{ filename }` | Restaura snapshot JSON em `data/arknet-db.json` e Prisma / `400` / `403` / `500` | **Apenas `role === 'admin'`** + middleware |
| `/api/whatsapp/webhook` | `GET`, `POST` | `src/app/api/whatsapp/webhook/route.ts` | `GET`: `hub.mode`, `hub.verify_token`, `hub.challenge`; `POST`: `MetaWebhookPayload` | `GET`: `challenge` (`200`) / `403`. `POST`: `200` | `GET`: valida `WHATSAPP_VERIFY_TOKEN`; **`POST`: sem verificação de assinatura `x-hub-signature-256`** |
| `/api/whatsapp/send` | `POST` | `src/app/api/whatsapp/send/route.ts` | `{ orderId, text, agentName, isConfirmation }` | Envia confirmação 1-clique ou mensagem manual via Meta API / `400`/`401`/`403`/`404`/`500` | `admin` ou `editor` |
| `/api/whatsapp/simulate` | `POST` | `src/app/api/whatsapp/simulate/route.ts` | `{ senderPhone, senderName, text, media, orderNumber }` | Executa `processIncomingWhatsAppMessage` localmente | **Sem autenticação** |

### 6.2 Funções de servidor, middleware e jobs
- **Middleware (`src/middleware.ts`):** Injecta cabeçalhos de segurança (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`, `Content-Security-Policy`) em todas as respostas (excepto `_next/static`, `_next/image`, `favicon.ico`) e valida `arknet_admin_token` via `src/lib/edge-auth.ts` para `/admin/*` (excepto `/admin/login`), `/api/admin/*` e `/api/upload`.
- **Persistência dupla (`src/lib/server-db.ts`):** Funções assíncronas escrevem no Prisma e mantêm cópia em `data/arknet-db.json` (`readServerDbFromPrisma`, `readServerDb`, `writeServerDb`, `saveProductServerAsync`, `deleteProductServerAsync`, `appendServerOrderAsync`, etc.).
- **Backups agendados ("lazy cron") (`src/lib/backup-service.ts`):** Não existe daemon cron em execução permanente no servidor Next.js; `checkAndRunScheduledBackup()` é executado quando um admin lista os backups em `GET /api/admin/backups`, comparando `Date.now()` com `nextBackupAt` em `data/backup-config.json` (`every_6h`, `daily`, `weekly`, `monthly`) e mantendo até `maxBackups` ficheiros em `data/backups/`. Existe também o script CLI `scripts/backup-db.mjs` para agendamento externo via crontab/Task Scheduler.

---

## 7. Base de dados

### 7.1 Esquemas Prisma e JSON fallback
O projecto define dois ficheiros de esquema idênticos nos modelos e distintos apenas no `datasource db`:
- `prisma/schema.prisma`: `provider = "sqlite"`, `url = env("DATABASE_URL")` (actualmente `prisma/dev.db` no repositório).
- `prisma/schema.postgres.prisma`: `provider = "postgresql"`, com `url` hardcoded `"postgresql://postgres:postgres@localhost:5432/arknet?schema=public"`.
- Ficheiro espelho/backup: `data/arknet-db.json` (contém todas as colecções + `settings` + `activities` + `recoveryTokens`).

### 7.2 Tabelas / Modelos confirmados em `prisma/schema.prisma`

| Modelo | Chave Primária | Campos Principais & Chaves Únicas | Relações |
| :--- | :--- | :--- | :--- |
| `AdminUser` | `id` (`cuid`) | `name`, `email` (`@unique`), `password?`, `passwordHash?`, `role` (`'admin' \| 'editor' \| 'ADMINISTRADOR'`), `avatar?`, `status`, `createdAt`, `lastLogin?` | — |
| `Customer` | `id` (`cuid`) | `name`, `email` (`@unique`), `password?`, `passwordHash?`, `phone`, `company?`, `nif?`, `address?`, `city?`, `avatar?`, `status`, `notes?`, `createdAt`, `lastLogin?` | `orders` (1:N), `reservations` (1:N), `tickets` (1:N) |
| `ProductCategory` | `id` (`cuid`) | `name` (`@unique`), `icon`, `description?`, `order`, `hideWhenEmpty` | `products` (1:N) |
| `Product` | `id` (`cuid`) | `name`, `slug?` (`@unique`), `description`, `categoryId?`, `category`, `brand?`, `price?`, `image`, `images?` (JSON), `inStock`, `quantity`, `featured`, `sku?`, `baseSpecs?`, `warranty?`, `warrantyDetails?`, `technicalSpecs?`, `packageContents?`, `applications?`, `createdAt`, `updatedAt` | `categoryRef` (N:1), `variants` (1:N), `orderItems` (1:N), `reservations` (1:N) |
| `ProductOption` | `id` (`cuid`) | `name` (`@unique`), `order` | `values` (1:N `ProductOptionValue`) |
| `ProductOptionValue` | `id` (`cuid`) | `optionId`, `value`, `hex?`, `order`; `@@unique([optionId, value])` | `optionRef` (N:1), `variants` (1:N `ProductVariantOption`) |
| `ProductVariant` | `id` (`cuid`) | `productId`, `sku` (`@unique`), `price?`, `stock`, `images?`, `specs?`, `active`, `order`, `createdAt`, `updatedAt` | `productRef` (N:1), `options` (1:N `ProductVariantOption`), `orderItems` (1:N) |
| `ProductVariantOption` | `id` (`cuid`) | `variantId`, `optionValueId`; `@@unique([variantId, optionValueId])` | Tabela pivot N:N entre `ProductVariant` e `ProductOptionValue` |
| `StoreOrder` | `id` (`cuid`) | `orderNumber` (`@unique`), `customerId?`, dados cliente/empresa/NIF/morada, `deliveryMethod?`, `paymentMethod?`, `total?`, `status`, `notes?`, `whatsappPhone?`, `botStatus?`, `receiptUrl?`, `receiptFilename?`, `receiptReceivedAt?`, `conversationHistory?` (JSON), `confirmedAt?`, `createdAt`, `updatedAt` | `customerRef` (N:1), `items` (1:N `StoreOrderItem`) |
| `StoreOrderItem` | `id` (`cuid`) | `orderId`, `productId?`, `variantId?`, `productName`, `variantSku?`, `variantLabel?`, `price?`, `quantity`, `image?` | `orderRef` (N:1 Cascade), `productRef` (N:1 SetNull), `variantRef` (N:1 SetNull) |
| `ProductReservation` | `id` (`cuid`) | `reservationNumber` (`@unique`), `productId?`, `customerId?`, `productName`, `productImage?`, `productPrice?`, dados cliente, `quantity`, `notes?`, `status`, `createdAt`, `updatedAt` | `productRef` (N:1 SetNull), `customerRef` (N:1 SetNull) |
| `ServiceLead` | `id` (`cuid`) | `name`, `email`, `phone`, `service`, `message`, `status`, `notes?`, `source?`, `createdAt`, `updatedAt` | — |
| `NewsletterSubscriber` | `id` (`cuid`) | `email` (`@unique`), `status`, `subscribedAt` | — |
| `NewsletterCampaign` | `id` (`cuid`) | `subject`, `body`, `coverImage?`, `coverImageAlt?`, `offerBannerImage?`, `offerBannerAlt?`, `offerBannerLink?`, `featuredProducts?` (JSON), `recipientCount`, `successCount`, `failCount`, `status`, `sentBy?`, `sentAt?`, `createdAt`, `updatedAt` | — |
| `Event` | `id` (`cuid`) | `title`, `slug` (`@unique`), `date`, `time?`, `location`, `format`, `description`, `fullDescription?`, `image?`, `capacity?`, `status`, `speakers?`, `schedule?`, `createdAt`, `updatedAt` | `registrations` (1:N) |
| `EventRegistration` | `id` (`cuid`) | `eventId`, `name`, `email`, `phone?`, `company?`, `position?`, `status`, `ticketCode?`, `registeredAt` | `eventRef` (N:1 Cascade) |
| `Course` | `id` (`cuid`) | `title`, `category`, `duration`, `level`, `format`, `description`, `price?`, `icon?`, `skills?`, `isPopular`, `createdAt` | — |
| `Project` | `id` (`cuid`) | `title`, `slug` (`@unique`), `client`, `category`, `sector?`, `year?`, `description`, `fullDescription?`, `metrics?`, `challenge?`, `solution?`, `results?`, `testimonial?`, `image?`, `gallery?`, `featured`, `order`, `createdAt` | — |
| `DailyActivity` | `id` (`cuid`) | `title`, `slug` (`@unique`), `date`, `category`, `summary`, `content`, `author?`, `image?`, `readTime?`, `tags?`, `featured`, `views`, `createdAt` | — |
| `Partner` | `id` (`cuid`) | `name`, `logo`, `website?`, `category?`, `order`, `active` | — |
| `Testimonial` | `id` (`cuid`) | `name`, `role`, `company`, `avatar?`, `text`, `rating`, `active`, `order` | — |
| `Job` | `id` (`cuid`) | `title`, `department`, `location`, `type`, `description`, `requirements?`, `responsibilities?`, `active`, `createdAt` | `applications` (1:N) |
| `JobApplication` | `id` (`cuid`) | `jobId?`, `jobTitle?`, `name`, `email`, `phone`, `resumeUrl?`, `message?`, `status`, `appliedAt` | `jobRef` (N:1 Cascade) |
| `CompanySetting` | `id` (`"global"`) | `companyName`, `tagline?`, `phones?`, `emails?`, `address?`, `city?`, `country?`, `whatsappChannelUrl?`, `whatsappNumber?`, `socialLinks?`, `institutionalText?`, `presentationLetter?`, `executiveTeam?`, `carouselSlides?`, `updatedAt` | — |
| `AuditActivity` | `id` (`cuid`) | `userId?`, `userName`, `action`, `target`, `targetId?`, `timestamp`, `details?` | — |
| `Ticket` | `id` (`cuid`) | `protocol` (`@unique`), `type`, `category`, `name`, `email`, `phone?`, `subject`, `message`, `orderNumber?`, `customerId?`, `status`, `priority`, `consentAccepted`, `consentAt`, `ipHash?`, `createdAt`, `updatedAt`, `resolvedAt?`; índices em `status`, `type`, `createdAt`, `protocol` | `customerRef` (N:1 SetNull), `notes` (1:N), `replies` (1:N) |
| `TicketNote` | `id` (`cuid`) | `ticketId`, `adminId`, `adminName?`, `content`, `createdAt`; índice `ticketId` | `ticketRef` (N:1 Cascade) |
| `TicketReply` | `id` (`cuid`) | `ticketId`, `adminId`, `adminName?`, `content`, `sentAt`, `channel`; índice `ticketId` | `ticketRef` (N:1 Cascade) |

### 7.3 Migrações e dados iniciais (Seeds)
- **Migrações:** Apenas existe `prisma/migrations/20261029120000_remove_hr_from_arknet_postgres.sql` (remoção das 32 tabelas de RH em PostgreSQL). A sincronização normal do esquema SQLite é feita via `npm run db:push` (`prisma db push`).
- **Seed (`prisma/seed.ts`):** Lê `data/arknet-db.json`, **apaga todos os registos** (`deleteMany()` em todas as tabelas por ordem de chaves estrangeiras) e volta a inserir a partir do JSON. **Nunca deve ser executado em produção** sobre dados reais sem backup prévio.

### 7.4 Diagrama de relações (Mermaid)

```mermaid
erDiagram
    ProductCategory ||--o{ Product : "classifica"
    Product ||--o{ ProductVariant : "possui"
    ProductOption ||--o{ ProductOptionValue : "define"
    ProductVariant ||--o{ ProductVariantOption : "configura"
    ProductOptionValue ||--o{ ProductVariantOption : "seleciona"

    Customer ||--o{ StoreOrder : "realiza"
    Customer ||--o{ ProductReservation : "reserva"
    Customer ||--o{ Ticket : "submete"

    StoreOrder ||--o{ StoreOrderItem : "contem"
    Product ||--o{ StoreOrderItem : "referenciado_em"
    ProductVariant ||--o{ StoreOrderItem : "variante_comprada"
    Product ||--o{ ProductReservation : "reservado_em"

    Ticket ||--o{ TicketNote : "regista"
    Ticket ||--o{ TicketReply : "responde"

    Event ||--o{ EventRegistration : "recebe"
    Job ||--o{ JobApplication : "recebe"
```

---

## 8. Autenticação e permissões

### 8.1 Fluxo de Login e Sessões (`src/app/api/auth/session/route.ts`, `src/lib/server-auth.ts`, `src/lib/edge-auth.ts`)
- **Login unificado (`/login` em `src/app/(store)/login/page.tsx`):**
  - Emails terminados em `@arknet.ao`, `@arknet.co.ao` ou iguais a `arknet133@gmail.com` são encaminhados directamente para `adminLogin` (`POST /api/auth/session` com `kind: 'admin'`).
  - Qualquer outro email tenta primeiro `customerLogin` (`kind: 'customer'`), com fallback para `adminLogin` caso falhe como cliente.
  - `/admin/login` e `/cliente/login` redireccionam automaticamente para `/login`.
- **Verificação de palavra-passe (`src/lib/server-auth.ts`):**
  - Padrão actual: `$scrypt$<salt_hex>$<hash_hex>` com `crypto.scryptSync(..., 64)` e `timingSafeEqual`.
  - Suporte legado: `verifyPassword` / `hashPasswordSync` (`src/lib/security-utils.ts`) comparando texto limpo ou hash `arkhash_...`.
  - Ao fazer login com sucesso, `POST /api/auth/session` re-gera o hash com `scrypt`, limpa `password: null`, actualiza `lastLogin` em `data/arknet-db.json` e no Prisma.
- **Tokens e Cookies:**
  - Tokens em formato `<payload_base64url>.<assinatura_HMAC_SHA256_base64url>`, assinados com `AUTH_SECRET` (exigido em `NODE_ENV === 'production'`; usa chave fixa local em desenvolvimento).
  - Validade: `7 dias` (`rememberMe !== false`) ou `12 horas` (admin / sem `rememberMe`).
  - Armazenamento: cookies `HttpOnly`, `SameSite=lax`, `secure: NODE_ENV === 'production'` (`arknet_admin_token` e `arknet_customer_token`), além de cópia em `localStorage` (`arknet_admin_token`, `arknet_customer_token`) enviada via cabeçalho `Authorization: Bearer ...` pelos contextos React.
- **Recuperação de palavra-passe (`src/app/api/auth/recovery/route.ts`):**
  - Gera código aleatório de 6 dígitos (`crypto.randomInt`), guarda hash SHA-256 em `db.recoveryTokens` com validade de 15 minutos, envia email via Nodemailer (`sendPasswordRecoveryEmail`), valida força estrita (`validatePasswordStrength`: mín. 8 caracteres, maiúscula, minúscula, dígito e símbolo) e actualiza tanto Prisma (`Customer`/`AdminUser`) como `data/arknet-db.json`.

### 8.2 Matriz de regras de acesso por perfil

| Recurso / Área | Público | Cliente (`customer`) | Editor (`editor`) | Administrador (`admin`) |
| :--- | :---: | :---: | :---: | :---: |
| Páginas institucionais & `/loja` | Permitido | Permitido | Permitido | Permitido |
| `/loja/checkout` & `/cliente/perfil` | Negado | Permitido | Negado (cookie distinto) | Negado (cookie distinto) |
| `/api/customer/tickets` | Negado (`401`) | Permitido (próprios tickets) | Negado (`401`) | Negado (`401`) |
| `/admin/*` (Middleware) | Redireccionado `/login` | Redireccionado `/login` | Permitido | Permitido |
| `/admin/utilizadores` (Sidebar UI) | — | — | Oculto na sidebar (visível se acedido por URL) | Permitido |
| `/api/admin/*` & `/api/upload` (Middleware) | `401` | `403` | Permitido | Permitido |
| `/api/admin/backups/restore` | `401` | `403` | **`403`** | Permitido |
| `/api/products` (`POST`/`PUT`/`DELETE`) | `401` | `401` | Permitido | Permitido |

---

## 9. Integrações externas

| Integração | O que faz | Onde é chamada | Variáveis de ambiente |
| :--- | :--- | :--- | :--- |
| **WhatsApp Business (Meta Cloud API) + Links `wa.me`** | Envia mensagens automáticas de resumo, pagamento, validação e atendimento (Bot Domingas Manuel) via `graph.facebook.com`. Sem credenciais, opera em modo mock (`[WHATSAPP MOCK SEND]`). Inclui botões directos `wa.me/244935208449` na loja, checkout, perfil e admin. | `src/lib/whatsapp/meta-api.ts`, `state-machine.ts`, `src/app/api/whatsapp/webhook/route.ts`, `/api/whatsapp/send`, `/api/whatsapp/simulate`, `src/lib/tickets/ticket-service.ts`, componentes `wa.me` | `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_API_VERSION`, `WHATSAPP_VERIFY_TOKEN`, `NEXT_PUBLIC_WHATSAPP_NUMBER` |
| **Email / SMTP (Nodemailer)** | Envio de emails de recuperação de senha, confirmação de encomendas e leads, confirmação de eventos, respostas a tickets do Livro de Reclamações, boas-vindas e campanhas de newsletter com imagens inline via CID. Sem SMTP configurado, cria conta de teste **Ethereal** (`smtp.ethereal.email`) ou modo simulado. | `src/lib/email-service.ts`, `src/lib/notifications.ts`, `src/lib/tickets/email-templates.ts`, `/api/auth/recovery`, `/api/newsletter/send`, `/api/newsletter/subscribe`, `/api/events/confirm-registration`, `/api/db` | `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `TICKETS_NOTIFY_EMAIL`, `NEXT_PUBLIC_SITE_URL`, `SITE_URL` |
| **Pagamentos** | **Sem gateway externo integrado.** Fluxo manual baseado em Transferência Bancária (IBANs BAI/BFA/BIC), Multicaixa Express (nº `+244 935 208 449`), Referência MCX GPO (apenas selecção no checkout), Proforma 30d e TPA no balcão, com envio e validação manual do comprovativo via WhatsApp. | `src/app/(store)/loja/checkout/page.tsx`, `src/components/fatura-jmatos.tsx`, `src/lib/fatura-config.ts`, `src/lib/whatsapp/templates.ts` | Nenhuma |
| **Armazenamento de ficheiros** | Armazenamento local em sistema de ficheiros (`public/uploads/` e `public/uploads/newsletter/`). **Não usa** S3, Cloudinary ou Supabase Storage. | `src/app/api/upload/route.ts`, `src/app/api/upload/newsletter/route.ts` | Nenhuma |
| **Analytics** | **Sem Google Analytics, Pixel ou serviço externo.** Os relatórios de `/admin/relatorios` são calculados localmente em JavaScript a partir de encomendas, leads e produtos em `ArknetDatabase`. | `src/lib/analytics-utils.ts`, `src/app/(store)/admin/relatorios/page.tsx` | Nenhuma |
| **Google Fonts (`Inter`)** | Carrega a fonte `Inter` durante o build/runtime através de `next/font/google` (requer acesso de rede em tempo de build). | `src/app/(store)/layout.tsx` | Nenhuma |

---

## 10. Configuração e ambiente

### 10.1 Variáveis de ambiente utilizadas no projecto
*(Apenas nomes e finalidade; valores reais omitidos por segurança.)*

| Variável | Onde é usada | Finalidade |
| :--- | :--- | :--- |
| `DATABASE_URL` | `prisma/schema.prisma` | String de ligação Prisma (`file:./dev.db` para SQLite local ou URL PostgreSQL). |
| `AUTH_SECRET` | `server-auth.ts`, `edge-auth.ts`, `ticket-service.ts`, `/api/health` | Chave secreta HMAC-SHA256 para assinar/verificar tokens de sessão e gerar hash de IP nos tickets. Obrigatória em produção. |
| `NEXT_PUBLIC_SITE_URL` | `email-service.ts`, `notifications.ts`, `newsletter-template.ts`, `tickets/email-templates.ts` | URL canónica pública usada na geração de links absolutos nos emails e newsletters. |
| `SITE_URL` | `email-service.ts`, `newsletter-template.ts`, `tickets/email-templates.ts`, `scripts/verify-tickets-module.mjs` | Fallback de servidor para `NEXT_PUBLIC_SITE_URL`. |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | `email/brand.ts`, `newsletter-template.ts`, `.env.example`, `.env.local` | Número oficial WhatsApp com indicativo internacional (`+244...`). |
| `SMTP_HOST` | `email-service.ts`, `notifications.ts`, `/api/health` | Endereço do servidor SMTP. |
| `SMTP_PORT` | `email-service.ts`, `notifications.ts` | Porta SMTP (`587` ou `465`). |
| `SMTP_SECURE` | `email-service.ts`, `notifications.ts` | Booleano (`true`/`false`) para TLS/SSL directo. |
| `SMTP_USER` | `email-service.ts`, `notifications.ts`, `email/brand.ts`, `tickets/email-templates.ts`, `/api/health` | Utilizador de autenticação SMTP e fallback para emails administrativos/cancelamento de newsletter. |
| `SMTP_PASS` | `email-service.ts`, `notifications.ts` | Palavra-passe ou App Password do servidor SMTP. |
| `SMTP_FROM` | `email-service.ts`, `notifications.ts` | Remetente formatado exibido nos cabeçalhos de email. |
| `TICKETS_NOTIFY_EMAIL` | `src/lib/tickets/email-templates.ts` | Destinatário dos alertas internos quando chega uma nova reclamação/pedido. |
| `WHATSAPP_PHONE_NUMBER_ID` | `src/lib/whatsapp/meta-api.ts` | ID do número de telefone na Meta WhatsApp Cloud API. |
| `WHATSAPP_ACCESS_TOKEN` | `src/lib/whatsapp/meta-api.ts` | Token Bearer de acesso à Meta Graph API. |
| `WHATSAPP_API_VERSION` | `src/lib/whatsapp/meta-api.ts` | Versão da Graph API (padrão `v21.0`). |
| `WHATSAPP_VERIFY_TOKEN` | `src/app/api/whatsapp/webhook/route.ts` | Token de verificação de subscrição do webhook Meta (padrão fallback `'ARKNET_WHATSAPP_VERIFY_TOKEN'`). |
| `NODE_ENV` | `prisma.ts`, `server-auth.ts`, `edge-auth.ts`, `session/route.ts`, `/api/health` | Define comportamento de produção (exigência estrita de `AUTH_SECRET`, cookies `Secure`, logs Prisma). |
| `HR_STORAGE_PATH`, `CRON_SECRET`, `HR_WHATSAPP_ENABLED`, `HR_ADMIN_INITIAL_PASSWORD`, `HR_TECH_INITIAL_PASSWORD`, `HR_EMPLOYEE_INITIAL_PASSWORD` | `.env.example`, `.env` *(não referenciadas no código `src/`)* | Variáveis remanescentes do antigo módulo de RH já removido. |

### 10.2 Instalação, execução, build e testes
1. **Instalar dependências:** `npm install`
2. **Configurar ambiente:** Copiar `.env.example` para `.env` / `.env.local` e gerar `AUTH_SECRET` com `npm run generate-secrets` (`scripts/generate-secrets.mjs`).
3. **Gerar cliente Prisma e sincronizar BD:** `npm run db:generate` e `npm run db:push` (e `npm run db:seed` apenas para ambiente inicial/demonstração).
4. **Desenvolvimento:** `npm run dev` (porta `3001`) ou no Windows através de `iniciar.bat` / `iniciar.ps1`.
5. **Build de produção & execução:** `npm run build` seguido de `npm run start` (porta `3001`).
6. **Testes unitários:** `npm test` (`tsx --test tests/**/*.test.ts`). Na verificação executada durante este levantamento, **25/25 testes em 5 suites passaram** (`auth.test.ts`, `pricing-and-cart.test.ts`, `products-customization.test.ts`, `recovery.test.ts`, `whatsapp-and-branding.test.ts`).

### 10.3 Scripts do `package.json` e pasta `scripts/`
- **`package.json`:**
  - `dev`: `next dev -p 3001` (Turbopack)
  - `dev:webpack`: `next dev --webpack -p 3001`
  - `build`: `next build`
  - `export`: `next build && node scripts/clean-export.mjs`
  - `start`: `next start -p 3001`
  - `test`: `tsx --test tests/**/*.test.ts`
  - `generate-secrets`: `node scripts/generate-secrets.mjs` (gera e grava `AUTH_SECRET` no `.env`)
  - `db:generate` / `db:push` / `db:seed` / `db:studio`: gestão Prisma ORM
- **Pasta `scripts/`:**
  - `scripts/backup-db.mjs`: copia `data/arknet-db.json` e `prisma/dev.db` para `backups/`.
  - `scripts/clean-export.mjs`: organiza ficheiros `.html` da pasta `out/` após export estático para alojamento Apache/cPanel.
  - `scripts/recover-products.mjs`: recupera imagens órfãs de `public/uploads/` como rascunhos de produtos.
  - `scripts/update-admin-credentials.mjs`: actualiza o `passwordHash` do utilizador `arknet133@gmail.com` em `prisma/dev.db` e `data/arknet-db.json`.
  - `scripts/test-email-send.mjs`: testa `sendPasswordRecoveryEmail` via `.env.local`/`.env`.
  - `scripts/verify-tickets-module.mjs`: script de verificação end-to-end para `/api/tickets` e `/api/admin/tickets`.
  - `scripts/check-actions.mjs`: consulta o estado do último run do GitHub Actions em `Arknet1/Sistema_Arknet`.

---

## 11. Deploy e infra-estrutura

> [!NOTE]
> Grande parte da infra-estrutura externa de servidor não reside no código-fonte. Os factos abaixo distinguem o que está explicitamente configurado no repositório do que carece de confirmação operacional (**A CONFIRMAR**).

- **Alojamento actual (VPS HostGator):** **A CONFIRMAR** (não existem ficheiros Terraform, Dockerfile, `ecosystem.config.js` do PM2 ou configurações Nginx/Apache do servidor no repositório; o `README.md` apenas descreve procedimento genérico com Node.js 20 LTS + PM2 + reverse proxy Nginx/Caddy/IIS ou Vercel/Railway com PostgreSQL).
- **Processo de publicação no repositório (`.github/workflows/main.yml`):**
  - Dispara no push para `main`: instala dependências (`npm install`), executa `npm run build` e usa `SamKirkland/FTP-Deploy-Action@v4.3.4` para enviar a pasta `out/` via FTP (`FTP_SERVER`, `FTP_USERNAME`, `FTP_PASSWORD`).
  - **Inconsistência crítica:** `next.config.ts` **não** possui `output: 'export'`, pelo que `npm run build` gera `.next/` (aplicação dinâmica Node/SSR com APIs e Prisma) e não `out/`. Os ficheiros estáticos existentes em `out/` (incluindo `out/.htaccess` Apache) são vestígios de builds estáticos anteriores. O processo real usado actualmente para publicar a versão dinâmica na VPS HostGator / produção é **A CONFIRMAR**.
- **Domínios, Servidor Web e SSL:**
  - Domínio canónico declarado no código: `https://www.arknet.co.ao` / `https://arknet.co.ao` (`layout.tsx`, `sitemap.ts`, `robots.ts`, `.env.example`, `.env.local`).
  - O domínio `loja.jmatostecnologias.net` (referido em utilização real e em `data/arknet-db.json` no email de cliente) não aparece configurado em `next.config.ts` nem no `.env`. Configuração de DNS, VirtualHosts Nginx/Apache, porta PM2 (ex.: `3000` vs `3001` do `package.json`) e certificados SSL/Let's Encrypt: **A CONFIRMAR**.
- **Base de dados e migração em produção:** `prisma/schema.prisma` usa SQLite (`file:./dev.db`); `prisma/schema.postgres.prisma` existe para PostgreSQL. Qual motor está activo na VPS de produção e como as migrações são aplicadas lá: **A CONFIRMAR**.
- **Email em produção:** Configurado via variáveis `SMTP_*` (`src/lib/email-service.ts`, `src/lib/notifications.ts`). Conta/serviço SMTP final em produção: **A CONFIRMAR**.
- **Backups e logs:**
  - Backups JSON automáticos/manuais em `data/backups/` via `/admin/definicoes` (`src/lib/backup-service.ts`, retém 15 ficheiros diários segundo `data/backup-config.json`), download integral em `/api/admin/backup` e script `scripts/backup-db.mjs` (`backups/`).
  - Logs de auditoria persistidos em `AuditActivity` (`prisma/schema.prisma`) e `db.activities`; logs de execução vão para `console.log`/`console.error` (stdout/stderr do processo Node/PM2 — localização no servidor **A CONFIRMAR**).
- **Como recuperar o catálogo em caso de perda:**
  1. **Via Painel Admin (`/admin/definicoes`):** Restaurar um snapshot guardado no servidor através da lista de backups (`POST /api/admin/backups/restore`, exclusivo para `role === 'admin'`) ou importar um ficheiro `.json` exportado manualmente.
  2. **Via Ficheiros de Upload (fotos órfãs em `public/uploads/`):** Executar `node scripts/recover-products.mjs` no servidor ou aceder à API `/api/products/recover` (`POST`) para recriar automaticamente registos de produtos para imagens sem produto associado.
  3. **Via Snapshot/Git:** Restaurar `data/arknet-db.json` e `prisma/dev.db` a partir de `backups/` ou `data/backups/` e sincronizar (`npm run db:push` / `npm run db:seed` apenas se a BD estiver vazia).

---

## 12. Interface e design

### 12.1 Componentes reutilizáveis principais (`src/components/`)
- **Corporativos / Institucionais:** `navbar.tsx`, `footer.tsx`, `hero.tsx`, `hero-globe.tsx`, `services.tsx`, `service-calculator.tsx`, `featured-products.tsx`, `sobre.tsx`, `porque-nos-escolher.tsx`, `portfolio.tsx`, `projects-featured-carousel.tsx`, `testimonials.tsx`, `partner-carousel.tsx`, `quote-request.tsx`, `proposta-servico-arknet.tsx`, `tickets-section.tsx`, `count-up.tsx`.
- **Loja J.Matos (`src/components/loja/` + raiz):** `loja-header.tsx`, `loja-mega-menu.tsx`, `loja-mobile-drawer.tsx`, `loja-category-carousel.tsx`, `loja-mini-cart.tsx`, `loja-footer.tsx`, `category-icons.ts`, `product-card.tsx`, `reserve-product-modal.tsx`, `fatura-jmatos.tsx`.
- **Backoffice (`src/components/admin/`):** `admin-layout.tsx`, `admin-sidebar.tsx`, `admin-header.tsx`, `stat-card.tsx`, `confirm-modal.tsx`, `export-button.tsx`, `image-upload.tsx`, `newsletter-image-slot.tsx`, `whatsapp-simulator-modal.tsx`.
- **UI Base (`src/components/ui/`):** `button.tsx`, `sheet.tsx` (estilo `base-nova` em `components.json` usando `radix-ui` e `@base-ui/react`).

### 12.2 Sistema de design (`src/app/main.css`, `src/app/(store)/layout.tsx`)
- **Identidade ARKNET (padrão `:root`):**
  - `--cor-primaria`: `#1F62B8` (azul corporativo)
  - `--cor-destaque` (`--color-secondary`): `#E30613` (vermelho destaque, hover `#b80510`, texto `#ffffff`)
  - Fundo `--color-background`: `#f5f7fa` | Texto `--color-foreground`: `#0f172a` | Raio base `--radius`: `0.75rem`
- **Identidade J.Matos Tecnologia (`.tema-jmatos` em `/loja/*`):**
  - `--cor-primaria`: `#1E78C2` (azul J.Matos)
  - `--cor-destaque` (`--color-secondary`): `#F7941D` (laranja J.Matos, hover `#e07f0f`, texto escuro `#0f172a` forçado com `!important` para contraste WCAG AA em badges/botões laranja).
- **Tipografia:** Fonte `Inter` carregada via `next/font/google` (`--font-inter`), aplicada sobre `var(--font-sans), system-ui, -apple-system, sans-serif`.
- **Responsividade:** Abordagem mobile-first com Tailwind CSS v4 (`min-[420px]`, `sm`, `md`, `lg`, `xl`), viewport explícita (`width: "device-width", initialScale: 1, maximumScale: 5` em `src/app/(store)/layout.tsx`), inputs com altura mínima `min-h-[44px]` e `text-base lg:text-sm` para evitar zoom automático no iOS e cumprir alvos tácteis, drawers móveis no menu da loja (`loja-mobile-drawer.tsx`) e sidebar colapsável no admin (`admin-sidebar.tsx`), além de folha de impressão A4 (`@media print` em `main.css`).
- **Estados de UI:**
  - **Carregamento:** Spinners (`Loader2 animate-spin`) nos wrappers de autenticação (`/admin`, `/login`, `/loja/checkout`, `/cliente/perfil`) e suspenses no `LojaLayout`.
  - **Erro / Bloqueio:** Banners em linha para erros de formulário/login, alerta de acesso restrito no `AdminLayoutWrapper` e página `not-found.tsx` (404).
  - **Vazio:** Ecrãs dedicados com CTA de retorno quando carrinho está vazio, favoritos vazios ou pesquisa sem resultados em `/loja`.
  - **Feedback global:** Sistema de toasts (`ToastProvider` em `src/lib/toast-context.tsx`: `success`, `error`, `info`).

---

## 13. Segurança e riscos

### 13.1 Validações e protecções existentes
- **Cabeçalhos HTTP globais (`src/middleware.ts`):** `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `HSTS` e `CSP`.
- **Criptografia de credenciais & sessões (`src/lib/server-auth.ts`, `src/lib/edge-auth.ts`):** `scryptSync` com salt aleatório de 16 bytes e `timingSafeEqual`; tokens assinados com HMAC-SHA256 e cookies `HttpOnly`.
- **Protecção contra spam e força bruta:**
  - Rate-limiting em `/api/auth/session` (5 tentativas / 15 min), `/api/auth/recovery` (5 envios / 5 tentativas / 15 min), `/api/tickets` (1/min e 5/hora + campo honeypot `website_url_hp`), `/api/newsletter/subscribe` (5/min) e `/api/db` (`create_order`: 10/min; `create_lead`: 5/min).
  - Validação estrita de schema com `zod` nas APIs de tickets (`src/lib/tickets/schemas.ts`) e sanitização HTML (`sanitizeText` / `sanitizeInput`).
  - Validação de extensão, MIME type e lista negra de executáveis em `/api/upload`, e verificação estrita de **magic bytes** + reprocessamento `sharp` em `/api/upload/newsletter`.

### 13.2 Pontos frágeis, riscos e vulnerabilidades confirmadas no código
1. **Endpoints administrativos ou sensíveis sem autenticação no handler (alto risco):**
   - `GET` e `POST` em `src/app/api/newsletter/subscribers/route.ts` definem `getAdminPayload` mas **não o chamam** — qualquer visitante pode listar todos os emails de subscritores ou importar emails em massa/disparar emails de boas-vindas.
   - `POST /api/whatsapp/simulate` (`src/app/api/whatsapp/simulate/route.ts`) não exige autenticação e altera sessões/pedidos no bot.
   - `POST /api/events/confirm-registration` (`src/app/api/events/confirm-registration/route.ts`) não exige autenticação — qualquer pessoa pode usar o endpoint como relay para enviar emails em nome da ARKNET.
   - `GET /api/products/recover` (`src/app/api/products/recover/route.ts`) e `GET /api/reservations/[id]` (`src/app/api/reservations/[id]/route.ts`) não exigem autenticação (o último expõe dados de contacto de reservas se o ID for conhecido).
2. **Webhook WhatsApp sem validação de assinatura (`src/app/api/whatsapp/webhook/route.ts`):** O método `POST` aceita payloads JSON sem validar o cabeçalho HMAC `x-hub-signature-256` da Meta Cloud API; além disso, `VERIFY_TOKEN` tem valor fallback literal `'ARKNET_WHATSAPP_VERIFY_TOKEN'`.
3. **Falha no controlo de acesso do perfil `editor`:**
   - `src/app/(store)/admin/layout.tsx` não passa `requireAdmin` para `AdminLayoutWrapper`, e `/admin/utilizadores` apenas oculta o botão na sidebar — um `editor` pode abrir `/admin/utilizadores` directamente e enviar alterações via `POST /api/db`, porque `/api/db` autoriza `editor` para sincronização total.
   - Em `/api/db` (`POST`), alterações em `users` via `/admin/utilizadores` gravam apenas no JSON sem sincronizar nem encriptar com `scrypt` na tabela `AdminUser` do Prisma.
4. **Registo alternativo sem validação estrita (`POST /api/db` `action: 'register_customer'`):** Ao contrário de `/api/auth/session` (`action: 'register'`), aceita criação de cliente pelo endpoint `/api/db` sem aplicar `validatePasswordStrength` nem garantir hashing `scrypt` no servidor.
5. **Credenciais / segredos / BD no repositório:**
   - `scripts/update-admin-credentials.mjs` contém email e palavra-passe de administrador em texto simples no código versionado.
   - `data/arknet-db.json` e `prisma/dev.db` estão versionados no Git (com dados de utilizadores, clientes, encomendas e hashes).
   - `prisma/schema.postgres.prisma` tem uma URL de ligação PostgreSQL com palavra-passe padrão escrita directamente no ficheiro.
6. **Configurações frágeis adicionais:**
   - `src/lib/notifications.ts` configura `tls: { rejectUnauthorized: false }` no Nodemailer (aceita certificados inválidos).
   - `src/middleware.ts` permite `'unsafe-inline'` e `'unsafe-eval'` em `script-src` na política `CSP`.
   - Rate-limiting (`rate-limit.ts`, `session/route.ts`, `ticket-service.ts`) e sessões WhatsApp (`session-store.ts`) vivem **em memória** do processo Node — reiniciam a cada deploy/restart e não partilham estado entre múltiplas instâncias.
   - `DataStoreManager` (`src/lib/data-store.ts`) copia o catálogo/dados públicos e tokens no `localStorage` do cliente (tokens no `localStorage` ficam acessíveis a eventual XSS, apesar de os cookies principais serem `HttpOnly`).
7. **Dependências / Código morto:**
   - `axios` (`package.json`) não é utilizado nos ficheiros de aplicação observados (usa `fetch`).
   - `src/lib/loja-category-utils.ts` é importado em `src/app/(store)/loja/loja-client.tsx` (linha 15) mas imediatamente sombreado por uma função local com o mesmo nome na linha 71.
   - `puppeteer-core` está nas `devDependencies` sem script correspondente em `package.json`.

---

## 14. Lacunas e pendentes

### 14.1 TODOs / FIXMEs e funcionalidades incompletas
- **TODOs / FIXMEs literais:** Não foram encontrados comentários `TODO`, `FIXME`, `HACK` ou `@ts-ignore` em `src/`, `scripts/`, `prisma/` ou `tests/` (via `git grep`).
- **Funcionalidades incompletas ou desalinhadas:**
  1. **Módulo de Carreiras incompleto:** Existem as tabelas `Job` e `JobApplication` (`prisma/schema.prisma`), o array `jobs` em `data/arknet-db.json` e a acção `create_application` em `POST /api/db`, mas **não existe página `/carreiras`** nem painel de gestão de vagas no `/admin`.
  2. **SSR de detalhe de produto e projecto lê dados mock (`INITIAL_DB`) em vez do Prisma:** `src/app/(store)/loja/[id]/page.tsx` (`generateMetadata` e `BreadcrumbJsonLd`) e `src/app/(store)/projetos/[slug]/page.tsx` chamam `dataStore.getProductById(id)` / `dataStore.getProjectBySlug(slug)` no servidor, que apenas lêem `INITIAL_DB` em memória (`src/lib/data-store.ts`). Projectos novos criados pelo admin podem sofrer `redirect('/projetos')` em SSR antes do cliente montar, e metadados SEO de produtos novos caem no fallback genérico.
  3. **Inconsistência na validação de palavra-passe no registo:** `src/app/(store)/cliente/registo/page.tsx` valida `password.length < 6` no frontend, enquanto a API (`POST /api/auth/session` `register`) exige `validatePasswordStrength` (mínimo 8 caracteres + maiúscula + minúscula + número + carácter especial).
  4. **Inconsistência de dados bancários (IBANs fictícios e divergentes):**
     - `src/lib/fatura-config.ts` lista `J.MATOS TECNOLOGIA, LDA.` com `baiIban: 'AO06 0040 0000 1234 5678 9012 3'`, `bfaIban: 'AO06 0006 0000 9876 5432 1098 7'` e `atlanticoIban`.
     - `src/app/(store)/loja/checkout/page.tsx` (linhas 386–403) apresenta os mesmos IBANs de teste mas menciona **Banco BIC** e titular **`ARKNET TECNOLOGIA LDA`**, igual ao `src/lib/whatsapp/templates.ts` (`bicIban` + `J.MATOS TECNOLOGIA LDA`).
  5. **Sessões activas simuladas no perfil de cliente:** Em `src/lib/customer-auth-context.tsx` (linhas 56–74), a lista de sessões/dispositivos mostrada em `/cliente/perfil` (tab Segurança) é estática/simulada em memória no frontend (`sess-current`, `sess-mobile`) e não reflecte sessões reais no servidor.
  6. **Autenticação admin em `localStorage` vs Cookie `Secure`:** Se correr `npm run start` (`NODE_ENV=production`) localmente em HTTP sem HTTPS, os cookies `HttpOnly` com `secure: true` não são gravados pelo browser, causando redireccionamento no `middleware.ts`.
  7. **Falta de paginação** na loja (`/loja`) e em listagens extensas caso o catálogo cresça substancialmente.

### 14.2 Perguntas a responder para fechar o Manual Técnico (**A CONFIRMAR**)
1. **Alojamento e Deploy:** Como está configurada a VPS HostGator (Nginx/Apache, PM2, versão Node, portas) e qual é o fluxo real de deploy em produção, dado que `.github/workflows/main.yml` aponta para `out/` por FTP mas a aplicação corre em modo SSR/API?
2. **Domínios em produção:** Qual é o papel oficial de `arknet.co.ao` vs `loja.jmatostecnologias.net` (apontam para o mesmo servidor/base de dados ou são instâncias separadas)?
3. **Base de dados de produção:** A produção usa SQLite (`prisma/dev.db`) ou PostgreSQL (`prisma/schema.postgres.prisma`)? Onde e com que frequência são guardados os backups externos fora da VPS?
4. **Dados bancários oficiais:** Quais são os IBANs reais (BAI, BFA, Atlântico/BIC) e o titular fiscal exacto (J.Matos Tecnologia vs ARKNET) a constar nas faturas proforma e templates WhatsApp?
5. **WhatsApp & SMTP:** A conta Meta WhatsApp Business Cloud API já tem `WHATSAPP_PHONE_NUMBER_ID` e `WHATSAPP_ACCESS_TOKEN` activos em produção ou o atendimento ainda decorre apenas via links `wa.me` + intervenção humana?
6. **Contas de RH e Carreiras:** As contas legadas de RH (`*.rh@arknet.co.ao`, `*.rh@jmatos.co.ao`) devem ser removidas da BD da loja e a funcionalidade de Carreiras (`Job` / `JobApplication`) será concluída ou removida?

---

## 15. Tabela-resumo (Índice Base para o Manual Técnico)

### 15.1 Páginas & Funcionalidades

| Rota | Área | Finalidade Resumida | Acesso |
| :--- | :--- | :--- | :--- |
| `/` | Institucional | Home ARKNET, serviços, destaques da loja, cotações e reclamações | Público |
| `/empresa` | Institucional | Sobre a empresa, carta de apresentação, equipa e parceiros | Público |
| `/servicos` | Institucional | Catálogo de serviços técnicos e simulador de orçamento | Público |
| `/servicos/[slug]` | Institucional | Detalhe técnico, FAQs e proposta de um serviço | Público |
| `/projetos` | Institucional | Portfólio de projectos realizados e blog/actividades diárias | Público |
| `/projetos/[slug]` | Institucional | Estudo de caso detalhado de um projecto | Público |
| `/eventos` | Institucional | Eventos, formações e inscrição com confirmação por email | Público |
| `/reclamacoes` | Institucional | Livro de Reclamações & Pedidos de Informação (tickets com protocolo) | Público |
| `/privacidade` | Institucional | Política de privacidade e tratamento de dados | Público |
| `/loja` | Loja J.Matos | Catálogo completo, pesquisa, filtros, categorias e destaques | Público |
| `/loja/[id]` | Loja J.Matos | Detalhe de produto, selecção de variantes, reserva, proforma e WhatsApp | Público |
| `/loja/carrinho` | Loja J.Matos | Gestão de artigos no carrinho | Público |
| `/loja/favoritos` | Loja J.Matos | Produtos guardados nos favoritos | Público |
| `/loja/checkout` | Loja J.Matos | Finalização de encomenda, pagamento e emissão de Proforma | Cliente |
| `/login` | Autenticação | Login unificado (Cliente/Admin), Registo e Recuperação de senha | Público |
| `/registo`, `/cliente/registo`, `/cliente/login` | Autenticação | Atalhos/formulário de registo e redireccionamento para `/login` | Público |
| `/cliente/perfil` | Área do Cliente | Dados, encomendas/faturas, reclamações, propostas, eventos e segurança | Cliente |
| `/admin/login` | Backoffice | Redireccionamento para `/login` | Público |
| `/admin` | Backoffice | Dashboard de visão geral e procura de reservas em trânsito | Admin / Editor |
| `/admin/relatorios` | Backoffice | Analytics de vendas/leads e exportação CSV/impressão executiva | Admin / Editor |
| `/admin/produtos` | Backoffice | CRUD completo de produtos, variantes, stock e imagens | Admin / Editor |
| `/admin/categorias` | Backoffice | Gestão de categorias e ordenação | Admin / Editor |
| `/admin/carrossel` | Backoffice | Gestão de slides do banner hero da loja | Admin / Editor |
| `/admin/pedidos` | Backoffice | Gestão de encomendas, validação 1-clique WhatsApp e faturação | Admin / Editor |
| `/admin/reservas` | Backoffice | Gestão de reservas de produtos em trânsito | Admin / Editor |
| `/admin/clientes` | Backoffice | Gestão de contas de clientes | Admin / Editor |
| `/admin/leads` | Backoffice | Gestão de leads comerciais / pedidos de serviço | Admin / Editor |
| `/admin/reclamacoes`, `/admin/reclamacoes/[id]` | Backoffice | Gestão de reclamações/tickets, notas internas, resposta e exportação CSV | Admin / Editor |
| `/admin/newsletter` | Backoffice | Gestão de subscritores, compositor editorial CID e histórico de envios | Admin / Editor |
| `/admin/whatsapp` | Backoffice | Configuração e simulador do Bot Domingas Manuel | Admin / Editor |
| `/admin/projetos` | Backoffice | Gestão de portfólio e actividades diárias | Admin / Editor |
| `/admin/eventos` | Backoffice | Gestão de eventos e inscrições | Admin / Editor |
| `/admin/testemunhos` | Backoffice | Gestão de testemunhos | Admin / Editor |
| `/admin/parceiros` | Backoffice | Gestão de parceiros tecnológicos | Admin / Editor |
| `/admin/definicoes` | Backoffice | Dados institucionais, backups automáticos/manuais e restauro JSON | Admin / Editor (restauro: Admin) |
| `/admin/utilizadores` | Backoffice | Gestão de utilizadores administrativos | Admin (UI sidebar) |

### 15.2 Endpoints da API (`src/app/api/`)

| Endpoint | Métodos | Finalidade | Autenticação |
| :--- | :--- | :--- | :--- |
| `/api/health` | `GET` | Diagnóstico de BD Prisma, JSON fallback, `AUTH_SECRET` e SMTP | Público |
| `/api/auth/session` | `GET`, `POST`, `DELETE` | Login, registo, alteração de senha, leitura e término de sessão | Público / Sessão |
| `/api/auth/recovery` | `POST` | Envio/validação de código 6 dígitos e reset de palavra-passe | Público |
| `/api/db` | `GET`, `POST` | Leitura sanitizada/admin da BD; acções granulares públicas; sincronização admin | Público (parcial) / Admin-Editor |
| `/api/products` | `GET`, `POST` | Listagem pública e criação de produto | Público (`GET`) / Admin-Editor (`POST`) |
| `/api/products/[id]` | `GET`, `PUT`, `DELETE` | Leitura, actualização e remoção atómica de produto | Público (`GET`) / Admin-Editor (`PUT`/`DELETE`) |
| `/api/products/recover` | `GET`, `POST` | Detecção e recuperação de imagens órfãs de produtos | Aberto (`GET`) / Admin-Editor (`POST`) |
| `/api/reservations/[id]` | `GET`, `PATCH`, `DELETE` | Consulta, actualização e eliminação de reserva | Aberto (`GET`) / Admin-Editor (`PATCH`/`DELETE`) |
| `/api/admin/orders/[id]` | `DELETE` | Eliminação permanente de encomenda | Admin / Editor |
| `/api/tickets` | `POST` | Submissão pública de reclamação / pedido de informação | Público (c/ rate limit e honeypot) |
| `/api/customer/tickets` | `GET` | Consulta de tickets do cliente autenticado | Cliente |
| `/api/admin/tickets` | `GET` | Listagem paginada/filtrada e estatísticas de tickets | Admin / Editor |
| `/api/admin/tickets/[id]` | `GET`, `PATCH`, `DELETE` | Detalhe (auto-transição), alteração de estado/prioridade, anonimização/eliminação | Admin / Editor |
| `/api/admin/tickets/[id]/notes` | `POST` | Adição de nota interna ao ticket | Admin / Editor |
| `/api/admin/tickets/[id]/reply` | `POST` | Resposta oficial ao cliente via Email / WhatsApp | Admin / Editor |
| `/api/admin/tickets/export` | `GET` | Exportação CSV de tickets | Admin / Editor |
| `/api/events/confirm-registration` | `POST` | Envio de email de estado de inscrição em evento | Aberto (sem auth) |
| `/api/newsletter/subscribe` | `POST` | Subscrição pública de newsletter + email boas-vindas | Público (rate limit) |
| `/api/newsletter/subscribers` | `GET`, `POST`, `PATCH`, `DELETE` | Listagem/importação/alteração/remoção de subscritores | Aberto (`GET`/`POST`) / Admin-Editor (`PATCH`/`DELETE`) |
| `/api/newsletter/send` | `POST`, `GET` | Envio de campanha/teste de newsletter e histórico | Admin / Editor |
| `/api/upload` | `POST`, `GET` | Upload e listagem de media em `public/uploads/` | Middleware (Admin / Editor) |
| `/api/upload/newsletter` | `POST` | Upload validado (magic bytes + `sharp`) para `public/uploads/newsletter/` | Admin / Editor |
| `/api/admin/backup` | `GET` | Download instantâneo da BD em JSON | Admin / Editor |
| `/api/admin/backups` | `GET`, `POST`, `DELETE` | Gestão de snapshots no servidor (`data/backups/`) | Admin / Editor |
| `/api/admin/backups/config` | `GET`, `POST` | Configuração da frequência e retenção de backups automáticos | Admin / Editor |
| `/api/admin/backups/download/[filename]` | `GET` | Descarregamento de snapshot específico | Admin / Editor |
| `/api/admin/backups/restore` | `POST` | Restauro da BD a partir de snapshot no servidor | Apenas Admin |
| `/api/whatsapp/webhook` | `GET`, `POST` | Verificação e recepção de mensagens da Meta Cloud API | Token (`GET`) / Aberto (`POST`) |
| `/api/whatsapp/send` | `POST` | Envio de confirmação ou mensagem manual WhatsApp pelo admin | Admin / Editor |
| `/api/whatsapp/simulate` | `POST` | Simulação local de mensagens recebidas pelo bot | Aberto (sem auth) |
