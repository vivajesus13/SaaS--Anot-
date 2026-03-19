# Stage 10 — Production Hardening Report
**Data:** 2026-03-11

---

## 1. Resumo

Auditoria completa de configuração de ambiente, credenciais hardcoded, chamadas a edge functions, e padrões de segurança. Todas as URLs e chaves hardcoded foram centralizadas em `src/shared/config/env.ts`.

---

## 2. Problemas Encontrados por Severidade

### 🔴 Crítico (Corrigido)
| Problema | Arquivo | Status |
|----------|---------|--------|
| Supabase URL + anon key hardcoded diretamente | `infrastructure/supabase/client.ts` | ✅ Usa `env.ts` |
| Anon key hardcoded em 2 locais no StaffManagementPage | `StaffManagementPage.tsx` | ✅ Usa `env.ts` |
| URL + key hardcoded com fallback inseguro | `StaffLoginPage.tsx` | ✅ Usa `env.ts` |
| 6 URLs hardcoded para edge function printnode | `shared/lib/printnode.ts` | ✅ Usa `env.ts` |

### 🟡 Alto
| Problema | Arquivo | Status |
|----------|---------|--------|
| StaffManagementPage faz `fetch()` direto a edge functions em vez de `supabase.functions.invoke()` | `StaffManagementPage.tsx` | ⚠️ Documentado — funcional mas inconsistente |
| StaffLoginPage faz `fetch()` direto (necessário pois não há sessão auth) | `StaffLoginPage.tsx` | ✅ Aceito — padrão correto para staff-auth sem JWT |
| `console.log/warn/error` em 86+ arquivos | Múltiplos | ⚠️ Aceitável para debug; remover em hardening futuro |

### 🟢 Médio
| Problema | Status |
|----------|--------|
| Nenhum sistema de logging estruturado (Sentry, LogRocket, etc.) | ⚠️ Recomendado para produção |
| Sem rate limiting no frontend para edge function calls | ⚠️ Rate limiting existe no backend via `check_rate_limit` |
| Testes PrintService falhando (16 testes — pré-existente) | ⚠️ Não relacionado a este stage |

### ⬜ Baixo
| Problema | Status |
|----------|--------|
| Chave anon duplicada no fallback de `env.ts` e `.env` | ✅ Aceitável — chave anon é publicável |

---

## 3. Arquivos Criados/Atualizados

| Arquivo | Ação |
|---------|------|
| `src/shared/config/env.ts` | ✅ Criado — config centralizada |
| `src/infrastructure/supabase/client.ts` | ✅ Atualizado — usa `env.ts` |
| `src/shared/lib/printnode.ts` | ✅ Atualizado — 6 URLs removidas |
| `src/modules/auth/pages/StaffLoginPage.tsx` | ✅ Atualizado — usa `env.ts` |
| `src/modules/auth/hooks/useStaffSessionVerifier.ts` | ✅ Atualizado — usa `env.ts` |
| `src/pages/dashboard/StaffManagementPage.tsx` | ✅ Atualizado — usa `env.ts` |

---

## 4. Padrões de Edge Function

| Padrão | Arquivos | Status |
|--------|----------|--------|
| `supabase.functions.invoke()` (correto) | `billingApi.ts`, `orders/api.ts`, `checkoutApi.ts`, `ComandaPanel.tsx`, `BroadcastWizard.tsx`, `WhatsAppConnectionModal.tsx` | ✅ OK |
| `fetch()` direto com `env.edgeFunctionUrl()` | `printnode.ts`, `StaffLoginPage.tsx`, `StaffManagementPage.tsx`, `useStaffSessionVerifier.ts` | ✅ Centralizado |

---

## 5. Segurança — Observações

- ✅ RLS policies cobrem todas as tabelas com isolamento por `store_id`
- ✅ Security definer functions para evitar recursão em RLS (`has_role`, `is_store_owner`, etc.)
- ✅ Audit logs imutáveis (REVOKE UPDATE/DELETE)
- ✅ Staff auth usa `sessionStorage` com expiração de 8h
- ✅ CPF não armazenado em `localStorage`
- ✅ Edge functions com `verify_jwt = false` + validação manual no código
- ⚠️ **Ação manual necessária:** Ativar Leaked Password Protection no Supabase Dashboard

---

## 6. Checklist de Produção

### Obrigatório Antes do Lançamento
- [x] Credenciais hardcoded centralizadas
- [x] URLs de edge functions centralizadas
- [x] Build estável
- [x] Testes sem regressões (52/69 — 17 pré-existentes)
- [ ] Ativar Leaked Password Protection no Supabase Dashboard
- [ ] Verificar backups automáticos do Supabase
- [ ] Testar fluxo completo de checkout (delivery + mesa + balcão)
- [ ] Testar fluxo de PDV completo
- [ ] Verificar integração WhatsApp em produção
- [ ] Testar impressão térmica em produção

### Recomendado
- [ ] Configurar monitoramento de erros (Sentry)
- [ ] Adicionar sitemap.xml dinâmico
- [ ] Revisar e corrigir os 17 testes falhando (PrintService + usePDVCart)
- [ ] Migrar `StaffManagementPage.tsx` fetch() para `supabase.functions.invoke()`
- [ ] Audit de performance com Lighthouse
- [ ] Configurar CSP headers no hosting

---

## 7. Itens Deliberadamente Adiados

| Item | Razão |
|------|-------|
| Migração de todos `fetch()` para `supabase.functions.invoke()` | StaffLogin/StaffManagement usam fetch por necessidade (sem JWT) ou por padrão legado funcional |
| Remoção de `console.log` em 86+ arquivos | Baixo risco, útil para debug; remover em batch dedicado |
| Logging estruturado (Sentry) | Requer configuração externa e secrets |
| CSP headers | Depende da plataforma de hospedagem |

---

*Gerado por Lovable AI — Stage 10*
