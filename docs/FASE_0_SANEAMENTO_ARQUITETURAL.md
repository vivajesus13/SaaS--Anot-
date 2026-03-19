# FASE 0 — SANEAMENTO ARQUITETURAL

> Auditoria técnica completa do projeto Anotô SaaS  
> Data: 2026-03-11 | Auditor: Arquiteto Principal

---

## 1. AUDITORIA ESTRUTURAL

### 1.1 Árvore Principal

```
src/
├── app/                    ✅ Bootstrap (providers, StorefrontProviders)
├── modules/                ⚠️  Parcialmente migrado (5 de ~12 domínios)
│   ├── auth/               ✅ Completo (components, hooks, pages)
│   ├── dashboard/          ⚠️  Só hooks (useDashboardStore)
│   ├── financial/          ⚠️  Pages OK, components são DUPLICATAS
│   ├── landing/            ✅ Completo
│   └── orders/             ⚠️  Pages OK, components parcialmente duplicados
├── components/             ❌ LEGADO — 11 subpastas, ~100+ arquivos
│   ├── admin/              80+ componentes (maior pasta do projeto)
│   ├── cart/               2 componentes
│   ├── checkout/           5 componentes
│   ├── financial/          6 componentes (DUPLICADOS em modules/financial)
│   ├── marketing/          4 componentes
│   ├── orders/             7 componentes (DUPLICADOS em modules/orders)
│   ├── pdv/                20+ componentes
│   ├── settings/           6 componentes
│   ├── staff/              3 componentes + types.ts
│   ├── storefront/         40+ componentes
│   └── ui/                 50+ shadcn components
├── hooks/                  ❌ LEGADO — 16 hooks não migrados
├── contexts/               ⚠️  3 arquivos (Cart barrel + Enhanced + StoreStatus)
├── pages/                  ⚠️  Mix de legado e re-exports
├── shared/                 ✅ Bem organizado (hooks, lib, types)
├── infrastructure/         ✅ Supabase client canônico
├── integrations/           ⚠️  Re-export legado de supabase client
├── services/               ⚠️  1 serviço (PrintService)
├── types/                  ⚠️  types/index.ts (canônico mas legado path)
└── assets/                 ✅ Imagens estáticas
```

### 1.2 Acoplamento Excessivo

| Problema | Arquivos | Impacto |
|---|---|---|
| `supabase` importado diretamente em 119 arquivos | Todos os componentes/hooks/pages | Impossível trocar backend, sem API layer |
| `src/hooks/` legado com 16 hooks ainda referenciados | 21 arquivos importam de `@/hooks/` | Migração modular incompleta |
| `src/contexts/` usado por 18 arquivos | Storefront inteiro | Não é legado funcional, mas path desorganizado |
| `DashboardLayout.tsx` com 305 linhas | Layout principal | Múltiplas responsabilidades |

### 1.3 Arquivos Grandes (>200 linhas) com Múltiplas Responsabilidades

| Arquivo | Linhas | Problema |
|---|---|---|
| `src/contexts/EnhancedCartContext.tsx` | 423 | Cart store + provider + types + actions |
| `src/pages/dashboard/DashboardLayout.tsx` | 305 | Auth + routing + realtime + UI + dialogs |
| `src/hooks/useActiveRestaurant.tsx` | 124 | Hook utilitário desnecessariamente complexo |
| `src/pages/storefront/StorefrontPage.tsx` | ~400+ | Página monolítica com lógica de negócio |

---

## 2. DETECÇÃO DE POLUIÇÃO E REDUNDÂNCIA

### 2.1 🔴 DUPLICATAS CONFIRMADAS (idênticos ou quase)

| Original (canônico) | Duplicata (legado) | Ação |
|---|---|---|
| `src/modules/financial/components/FinancialCharts.tsx` | `src/components/financial/FinancialCharts.tsx` | REMOVER legado |
| `src/modules/financial/components/FinancialSummaryCards.tsx` | `src/components/financial/FinancialSummaryCards.tsx` | REMOVER legado |
| `src/modules/financial/components/SalesTable.tsx` | `src/components/financial/SalesTable.tsx` | REMOVER legado |
| `src/modules/financial/components/TransactionFormDialog.tsx` | `src/components/financial/TransactionFormDialog.tsx` | REMOVER legado |
| `src/modules/financial/components/TransactionsTable.tsx` | `src/components/financial/TransactionsTable.tsx` | REMOVER legado |
| `src/modules/financial/components/constants.ts` | `src/components/financial/constants.ts` | REMOVER legado |
| `src/modules/orders/components/OrdersHeader.tsx` | `src/components/orders/OrdersHeader.tsx` | REMOVER legado |
| `src/modules/orders/components/OrdersList.tsx` | `src/components/orders/OrdersList.tsx` | REMOVER legado |
| `src/modules/orders/components/OrdersListItem.tsx` | `src/components/orders/OrdersListItem.tsx` | REMOVER legado |
| `src/modules/orders/components/OrdersStatusFilters.tsx` | `src/components/orders/OrdersStatusFilters.tsx` | REMOVER legado |
| `src/modules/orders/components/OrdersSummaryCards.tsx` | `src/components/orders/OrdersSummaryCards.tsx` | REMOVER legado |
| `src/modules/orders/components/OrdersPage.test.tsx` | `src/components/orders/OrdersPage.test.tsx` | REMOVER legado |
| `src/shared/hooks/useTranslation.tsx` | `src/hooks/useTranslation.tsx` | REMOVER legado |
| `src/shared/hooks/useFormValidation.tsx` | `src/hooks/useFormValidation.tsx` | REMOVER legado |
| `src/shared/hooks/use-toast.ts` | `src/hooks/use-toast.ts` | REMOVER legado |

### 2.2 🟡 RE-EXPORTS LEGADOS (shims de compatibilidade)

Cada um destes é apenas `export { default } from "@/modules/..."`:

| Arquivo | Referenciado por | Ação |
|---|---|---|
| `src/pages/Landing.tsx` | App.tsx (lazy import) | MANTER por ora (usado no router) |
| `src/pages/ForgotPasswordPage.tsx` | App.tsx | MANTER |
| `src/pages/ResetPasswordPage.tsx` | App.tsx | MANTER |
| `src/pages/StaffLoginPage.tsx` | App.tsx | MANTER |
| `src/pages/dashboard/OrdersPage.tsx` | App.tsx | MANTER |
| `src/pages/dashboard/FinancialPage.tsx` | App.tsx | MANTER |
| `src/components/LoginModal.tsx` | Landing.tsx | CONSOLIDAR |
| `src/components/SignupModal.tsx` | Landing.tsx | CONSOLIDAR |
| `src/components/storefront/StorefrontAuthModal.tsx` | StorefrontPage.tsx | CONSOLIDAR |
| `src/integrations/supabase/client.ts` | 119 arquivos | MANTER (custo alto de migrar) |

### 2.3 🟡 HOOKS LEGADOS em `src/hooks/` (não migrados)

| Hook | Usado por | Classificação |
|---|---|---|
| `useStorefrontData.tsx` | StorefrontPage + múltiplos | MIGRAR → `modules/storefront/hooks/` |
| `useStorefrontUI.tsx` | StorefrontPage | MIGRAR → `modules/storefront/hooks/` |
| `useStorefrontCriticalAssets.ts` | StorefrontPage | MIGRAR → `modules/storefront/hooks/` |
| `useStorefrontPrefetch.ts` | StorefrontPage | MIGRAR → `modules/storefront/hooks/` |
| `useUnifiedProductFlow.tsx` | StorefrontPage | MIGRAR → `modules/storefront/hooks/` |
| `useFavorites.tsx` | 3 componentes | MIGRAR → `modules/storefront/hooks/` |
| `usePDVData.tsx` | PDV + 6 componentes | MIGRAR → `modules/pdv/hooks/` |
| `usePDVCart.tsx` | PDV componentes | MIGRAR → `modules/pdv/hooks/` |
| `usePDVProducts.tsx` | WaiterPOSPage | MIGRAR → `modules/pdv/hooks/` |
| `usePDVKeyboardShortcuts.tsx` | PDVPage | MIGRAR → `modules/pdv/hooks/` |
| `useActiveRestaurant.tsx` | 3 páginas dashboard | MIGRAR → `modules/dashboard/hooks/` |
| `useTranslation.tsx` | 1 arquivo | REMOVER (duplicata de shared) |
| `useFormValidation.tsx` | 1 arquivo | REMOVER (duplicata de shared) |
| `use-toast.ts` | 1 arquivo (toaster.tsx) | REMOVER (duplicata de shared) |
| `usePDVCart.test.tsx` | Teste | MIGRAR com hook |
| `usePDVData.test.tsx` | Teste | MIGRAR com hook |

### 2.4 🟡 COMPONENTES SEM USO APARENTE ou REDUNDANTES

| Arquivo | Observação |
|---|---|
| `src/components/orders/OrdersHourlyChart.tsx` | Existe em `components/orders/` mas NÃO em `modules/orders/` — pode ser legado |
| `src/components/storefront/OrdersModal.tsx` | Verificar se usado vs. `OrderHistoryContent` |
| `src/components/storefront/ComboUpsellModal.tsx` | Verificar uso real |
| `src/components/storefront/DoughUpsellModal.tsx` | Verificar uso real |
| `src/components/storefront/SrPizzaButton.tsx` | Nome suspeito — verificar |

### 2.5 Chamadas Supabase Espalhadas

**119 arquivos** importam diretamente `supabase` e fazem queries inline. Não existe API layer ou service layer. Isso significa:
- Sem cache centralizado fora do React Query
- Sem tipagem consistente de respostas
- Sem retry/error handling padronizado
- Sem possibilidade de trocar backend

### 2.6 Hardcodes Encontrados

| Tipo | Localização | Risco |
|---|---|---|
| Supabase URL + anon key | `src/infrastructure/supabase/client.ts` | Baixo (publishable key, mas deveria usar env) |
| `localStorage` keys espalhadas | `EnhancedCartContext`, `useCustomerSession`, etc. | Médio (sem namespace padronizado) |

---

## 3. CLASSIFICAÇÃO TÉCNICA

### REMOVER (15 arquivos)

```
src/components/financial/FinancialCharts.tsx
src/components/financial/FinancialSummaryCards.tsx
src/components/financial/SalesTable.tsx
src/components/financial/TransactionFormDialog.tsx
src/components/financial/TransactionsTable.tsx
src/components/financial/constants.ts
src/components/orders/OrdersHeader.tsx
src/components/orders/OrdersList.tsx
src/components/orders/OrdersListItem.tsx
src/components/orders/OrdersStatusFilters.tsx
src/components/orders/OrdersSummaryCards.tsx
src/components/orders/OrdersPage.test.tsx
src/hooks/useTranslation.tsx
src/hooks/useFormValidation.tsx
src/hooks/use-toast.ts
```

### CONSOLIDAR (3 arquivos — atualizar imports)

```
src/components/LoginModal.tsx → Landing.tsx deve importar de @/modules/auth direto
src/components/SignupModal.tsx → Landing.tsx deve importar de @/modules/auth direto
src/components/storefront/StorefrontAuthModal.tsx → consumidor deve importar de @/modules/auth
```

### MIGRAR (12 hooks → módulos)

```
src/hooks/useStorefrontData.tsx → src/modules/storefront/hooks/
src/hooks/useStorefrontUI.tsx → src/modules/storefront/hooks/
src/hooks/useStorefrontCriticalAssets.ts → src/modules/storefront/hooks/
src/hooks/useStorefrontPrefetch.ts → src/modules/storefront/hooks/
src/hooks/useUnifiedProductFlow.tsx → src/modules/storefront/hooks/
src/hooks/useFavorites.tsx → src/modules/storefront/hooks/
src/hooks/usePDVData.tsx → src/modules/pdv/hooks/
src/hooks/usePDVCart.tsx → src/modules/pdv/hooks/
src/hooks/usePDVProducts.tsx → src/modules/pdv/hooks/
src/hooks/usePDVKeyboardShortcuts.tsx → src/modules/pdv/hooks/
src/hooks/useActiveRestaurant.tsx → src/modules/dashboard/hooks/
src/contexts/ → src/modules/storefront/contexts/ (Cart + StoreStatus)
```

### MANTER

```
src/integrations/supabase/client.ts (re-export) — custo de migrar 119 arquivos > benefício
src/pages/*.tsx (re-exports para App.tsx) — funcionam como lazy entry points
src/components/ui/ — shadcn, não mexer
src/shared/ — bem organizado
src/infrastructure/ — bem organizado
src/App.tsx — limpo e bem estruturado
```

---

## 4. MATRIZ DE IMPACTO

| # | Descrição | Arquivos | Impacto | Risco | Prioridade | Ação |
|---|---|---|---|---|---|---|
| 1 | **Duplicatas financial/** | 6+6 arquivos | Confusão de import, bugs silenciosos | Baixo | 🔴 Crítica | Deletar `components/financial/`, atualizar import em `FinancialPage.tsx` |
| 2 | **Duplicatas orders/** | 7+6 arquivos | Idem | Baixo | 🔴 Crítica | Deletar `components/orders/`, atualizar import em `OrdersPage.tsx` |
| 3 | **Hooks duplicados** (3) | use-toast, useTranslation, useFormValidation | Importações inconsistentes | Baixo | 🔴 Crítica | Deletar de `src/hooks/`, atualizar 3 imports |
| 4 | **Re-exports shim desnecessários** | LoginModal, SignupModal, StorefrontAuthModal | Indireção inútil | Nenhum | 🟡 Alta | Atualizar consumidores, deletar shims |
| 5 | **119 arquivos com import supabase direto** | Todo o projeto | Sem API layer, acoplamento total | Alto | 🟡 Alta | Planejar service layer por domínio (Fase 2+) |
| 6 | **16 hooks em `src/hooks/`** | 21 consumidores | Migração modular incompleta | Médio | 🟡 Alta | Migrar para módulos, deixar re-exports temporários |
| 7 | **DashboardLayout 305 linhas** | 1 arquivo | Múltiplas responsabilidades | Médio | 🟢 Média | Extrair hooks e sub-componentes |
| 8 | **`src/contexts/` fora de módulo** | 3 arquivos, 18 consumidores | Path inconsistente | Baixo | 🟢 Média | Mover para `modules/storefront/` |
| 9 | **`src/services/PrintService.ts`** fora de infra | 1 arquivo | Inconsistente com arquitetura | Nenhum | 🔵 Baixa | Mover para `infrastructure/printnode/` |
| 10 | **`src/types/index.ts`** em path raiz | Canônico mas path legado | Inconsistente | Nenhum | 🔵 Baixa | Já re-exportado de `shared/types/` — OK |

---

## 5. ARQUITETURA-ALVO

```
src/
├── app/                          # Bootstrap, routing, providers
│   ├── App.tsx                   # Router only
│   ├── main.tsx                  # Entry point
│   ├── providers.tsx             # QueryClient, Auth, Tooltip
│   └── StorefrontProviders.tsx   # Cart + StoreStatus (storefront only)
│
├── modules/                      # Feature modules (domínios de negócio)
│   ├── auth/                     ✅ Já completo
│   ├── landing/                  ✅ Já completo
│   ├── dashboard/
│   │   ├── components/           # DashboardBottomNav, FixedQuickActions, etc.
│   │   ├── hooks/                # useDashboardStore, useActiveRestaurant
│   │   └── pages/                # DashboardLayout, DashboardHome
│   ├── orders/                   ✅ Quase completo (precisa limpar duplicatas)
│   ├── financial/                ✅ Quase completo (precisa limpar duplicatas)
│   ├── storefront/
│   │   ├── components/           # Todos de src/components/storefront/
│   │   ├── hooks/                # useStorefrontData, useFavorites, etc.
│   │   ├── contexts/             # CartContext, StoreStatusContext
│   │   └── pages/                # StorefrontPage, CartPage, etc.
│   ├── pdv/
│   │   ├── components/           # Todos de src/components/pdv/
│   │   ├── hooks/                # usePDVData, usePDVCart, etc.
│   │   └── pages/                # PDVPageNew, PDVCheckoutPage
│   ├── menu/
│   │   ├── components/           # admin/menu/*, CategoryEditors, Wizards
│   │   └── pages/                # MenuManagerPage, UnifiedCategoryPage
│   ├── checkout/
│   │   ├── components/           # CheckoutLayout, CheckoutProgress, etc.
│   │   └── pages/                # Service, Address, Payment, Summary
│   ├── settings/
│   │   ├── components/           # SettingsTabs
│   │   └── pages/                # SettingsPage + sub-pages
│   ├── staff/
│   │   ├── components/           # StaffTable, PermissionsDialog
│   │   └── pages/                # StaffManagementPage
│   ├── inventory/
│   │   ├── components/           # InventoryManager, StockAdjustment
│   │   └── pages/                # InventoryPage
│   ├── marketing/
│   │   ├── components/           # BroadcastWizard, CouponsModal, etc.
│   │   └── pages/                # IntegrationsHubPage
│   ├── analytics/
│   │   ├── components/           # Charts
│   │   └── pages/                # AnalyticsPage, CustomerAnalyticsPage
│   └── superadmin/
│       └── pages/                # SuperAdmin*
│
├── shared/                       # Cross-cutting concerns
│   ├── components/               # ErrorBoundary, MascotSpinner, NavLink, ThemeToggle
│   ├── hooks/                    ✅ Já organizado
│   ├── lib/                      ✅ Já organizado
│   └── types/                    ✅ Já organizado
│
├── infrastructure/               # External services
│   ├── supabase/                 ✅ Client canônico
│   ├── printnode/                # PrintService
│   └── whatsapp/                 # Edge functions helpers
│
└── assets/                       ✅ OK
```

### Regras de Dependência

```
modules/X → shared/          ✅ OK
modules/X → modules/Y        ⚠️ Apenas via barrel export (index.ts)
modules/X → infrastructure/  ✅ OK
shared/ → modules/           ❌ PROIBIDO
infrastructure/ → shared/    ✅ OK
```

---

## 6. PLANO DE SANEAMENTO

### Etapa 1 — LIMPEZA (Risco: Nenhum)
**Objetivo: Remover código morto confirmado**

- [ ] Deletar `src/components/financial/` inteiro (6 arquivos)
- [ ] Atualizar `src/modules/financial/pages/FinancialPage.tsx` imports → `@/modules/financial/components/`
- [ ] Deletar `src/components/orders/OrdersHeader.tsx`, `OrdersList.tsx`, `OrdersListItem.tsx`, `OrdersStatusFilters.tsx`, `OrdersSummaryCards.tsx`, `OrdersPage.test.tsx`
- [ ] Verificar se `OrdersHourlyChart.tsx` está em `modules/orders/` — se não, mover; se sim, deletar legado
- [ ] Atualizar `src/modules/orders/pages/OrdersPage.tsx` imports → `@/modules/orders/components/`
- [ ] Deletar `src/hooks/useTranslation.tsx` — atualizar `SubscriptionPage.tsx` → `@/shared/hooks/useTranslation`
- [ ] Deletar `src/hooks/useFormValidation.tsx` — atualizar `SettingsPage.tsx` → `@/shared/hooks/useFormValidation`
- [ ] Deletar `src/hooks/use-toast.ts` — atualizar `toaster.tsx` → `@/shared/hooks/use-toast`

### Etapa 2 — CONSOLIDAÇÃO (Risco: Baixo)
**Objetivo: Eliminar re-exports desnecessários**

- [ ] `src/components/LoginModal.tsx` → Landing.tsx importa direto de `@/modules/auth/components/LoginModal`
- [ ] `src/components/SignupModal.tsx` → idem
- [ ] `src/components/storefront/StorefrontAuthModal.tsx` → consumidor importa de `@/modules/auth/`
- [ ] Deletar os 3 shims acima

### Etapa 3 — REORGANIZAÇÃO POR DOMÍNIO (Risco: Médio)
**Objetivo: Migrar hooks/components para seus módulos**

**Fase 3a — Hooks Storefront**
- [ ] Criar `src/modules/storefront/hooks/`
- [ ] Mover: `useStorefrontData`, `useStorefrontUI`, `useStorefrontCriticalAssets`, `useStorefrontPrefetch`, `useUnifiedProductFlow`, `useFavorites`
- [ ] Deixar re-exports temporários em `src/hooks/` (optional, depende do volume de consumidores)
- [ ] Mover `src/contexts/` → `src/modules/storefront/contexts/`

**Fase 3b — Hooks PDV**
- [ ] Criar `src/modules/pdv/hooks/`
- [ ] Mover: `usePDVData`, `usePDVCart`, `usePDVProducts`, `usePDVKeyboardShortcuts` + testes

**Fase 3c — Hook Dashboard**
- [ ] Mover `useActiveRestaurant` → `src/modules/dashboard/hooks/`

### Etapa 4 — PADRONIZAÇÃO DE BACKEND (Risco: Alto — planejar bem)
**Objetivo: Criar API layer por domínio**

- [ ] Criar `src/modules/orders/api.ts` — centralizar queries de orders
- [ ] Criar `src/modules/storefront/api.ts` — centralizar queries do storefront
- [ ] Criar `src/modules/menu/api.ts` — centralizar queries de menu/categories/products
- [ ] Gradualmente migrar chamadas `supabase.from(...)` espalhadas → funções no api.ts do módulo
- [ ] Mover `src/services/PrintService.ts` → `src/infrastructure/printnode/`

### Etapa 5 — HARDENING (Risco: Médio)
**Objetivo: Preparar para produção SaaS**

- [ ] Refatorar `DashboardLayout.tsx` — extrair hooks e sub-componentes
- [ ] Audit de consistência de error handling (patterns de loading/error/empty)
- [ ] Audit de localStorage keys (padronizar prefixos por tenant)
- [ ] Mover Supabase URL/key para variáveis de ambiente (`.env`)
- [ ] Revisar se todos os componentes usam design tokens (sem cores hardcoded)

---

## 7. ENTREGÁVEIS

### 7.1 Inventário Técnico

| Domínio | Páginas | Componentes | Hooks | Status Modular |
|---|---|---|---|---|
| Auth | 3 | 3 | 3 | ✅ Completo |
| Landing | 1 | 8 | 0 | ✅ Completo |
| Dashboard | 2 | 10+ | 2 | ⚠️ Parcial |
| Orders | 1 | 6 | 3 | ⚠️ Duplicatas |
| Financial | 1 | 5 | 0 | ⚠️ Duplicatas |
| Storefront | 7 | 40+ | 6 | ❌ Não migrado |
| PDV | 3 | 20+ | 4 | ❌ Não migrado |
| Menu | 4 | 15+ | 0 | ❌ Não migrado |
| Checkout | 4 | 5 | 0 | ❌ Não migrado |
| Settings | 8 | 6 | 0 | ❌ Não migrado |
| Inventory | 1 | 5 | 0 | ❌ Não migrado |
| Marketing | 1 | 4 | 0 | ❌ Não migrado |
| Analytics | 2 | 7 | 0 | ❌ Não migrado |
| Staff | 1 | 3 | 0 | ❌ Não migrado |
| Super Admin | 6 | 0 | 0 | ❌ Não migrado |

### 7.2 Lista de Duplicidades (15 arquivos para deletar)

Ver seção 2.1 acima.

### 7.3 Arquivos Suspeitos de Estarem Sem Uso

| Arquivo | Motivo |
|---|---|
| `src/components/storefront/OrdersModal.tsx` | Possível substituição por `OrderHistoryContent` |
| `src/components/storefront/ComboUpsellModal.tsx` | Verificar se `DynamicUpsellModal` o substitui |
| `src/components/storefront/DoughUpsellModal.tsx` | Idem |
| `src/components/storefront/SrPizzaButton.tsx` | Nome específico — possivelmente legado |
| `src/App.css` | Verificar se está vazio ou tem estilos legados |
| `src/components/storefront/ProductSearch.tsx` | Pode ter sido substituído por `InlineCategorySearch` |
| `src/components/storefront/ProductFilters.tsx` | Verificar uso real |

### 7.4 Pontos Perigosos

1. **119 arquivos com supabase direto** — sem API layer, sem separação de concerns
2. **Sem error boundary por módulo** — apenas 1 global
3. **DashboardLayout.tsx** — single point of failure com auth + realtime + routing
4. **localStorage sem namespace** — risco de colisão entre tenants em keys não prefixadas

### 7.5 Ordem Ideal de Implementação

```
FASE 0 (este documento) — Diagnóstico ✅
  ↓
Etapa 1 — Limpeza (15 arquivos duplicados) — 30min, risco zero
  ↓
Etapa 2 — Consolidação (3 shims) — 15min, risco zero
  ↓
Etapa 3a — Migrar hooks storefront — 1h, risco baixo
  ↓
Etapa 3b — Migrar hooks PDV — 30min, risco baixo
  ↓
Etapa 3c — Migrar hook dashboard — 10min, risco zero
  ↓
Etapa 4 — API layer por módulo — 4h+, risco médio
  ↓
Etapa 5 — Hardening — 2h, risco médio
```

### 7.6 O que NÃO Deve Ser Mexido na Primeira Fase

- ❌ `src/components/ui/` — shadcn, não tocar
- ❌ `src/components/admin/` — 80+ componentes, migrar apenas em fases posteriores
- ❌ `src/components/storefront/` — migrar componentes apenas na Fase 3a+
- ❌ `src/components/pdv/` — migrar apenas na Fase 3b+
- ❌ `src/integrations/supabase/client.ts` — re-export com 119 consumidores, custo > benefício
- ❌ `src/integrations/supabase/types.ts` — arquivo read-only (gerado)
- ❌ Edge Functions — estáveis, não relacionadas à arquitetura front
- ❌ `index.css` / `tailwind.config.ts` — design system, não mexer sem motivo
- ❌ Lógica de negócio (preços, fidelidade, estoque) — não é escopo de saneamento

---

## RESUMO EXECUTIVO

| Métrica | Valor |
|---|---|
| Arquivos duplicados confirmados | **15** |
| Re-exports legados dispensáveis | **3** |
| Hooks em path legado | **16** (12 para migrar, 3 para deletar, 1 para decidir) |
| Arquivos com supabase direto | **119** |
| Módulos completos | **2 de 15** |
| Risco da Etapa 1+2 | **Zero** |
| Tempo estimado Etapa 1+2 | **45 minutos** |

> **Recomendação**: Executar Etapas 1 e 2 imediatamente. São operações de risco zero que removem 18 arquivos de lixo técnico e eliminam fontes de confusão. As etapas seguintes requerem aprovação para prosseguir.
