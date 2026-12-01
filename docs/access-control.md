# Autenticação (JWT) e gestão de acesso

## Como funciona
1. `POST /api/auth/login` valida e-mail/senha e devolve `{ accessToken, tokenType, expiresIn, user }`.
   `user.permissions` traz o mapa `{ modulo: { acao: true } }` usado pelo frontend.
2. O frontend envia `Authorization: Bearer <token>` em toda chamada.
3. O middleware `authenticate` valida o token (HS256, `JWT_SECRET`) e **recarrega do banco** o usuário e o perfil a cada requisição,
   então mudanças de perfil, desativação de perfil ou exclusão de usuário valem na hora (sem esperar o token expirar).
4. `authorize(modulo, acao)` bloqueia com 403 quando falta a permissão. `is_adm = 1` libera tudo.

Regras do acesso efetivo: admin → tudo; perfil ativo → permissões do perfil; sem perfil ou perfil inativo → nada.

## Módulos e ações
Definidos em `src/shared/access/permissions.ts` (espelho de `MODULES` no frontend):
`dashboard1:view`, `dashboard2:view`, `employees:view|create|edit|delete`, `profiles:view|create|edit|delete`.

## Rotas
| Método | Rota | Permissão |
|---|---|---|
| POST | /api/auth/login | pública |
| GET | /api/auth/me | autenticado |
| POST | /api/auth/register | employees:create |
| GET | /api/profiles, /api/profiles/:id | profiles:view |
| POST | /api/profiles | profiles:create |
| PUT | /api/profiles/:id | profiles:edit |
| DELETE | /api/profiles/:id | profiles:delete (só sem usuários vinculados) |
| GET | /api/users | employees:view |
| GET | /api/users/profile-options | employees:view (só id/nome/ativo dos perfis) |
| PUT | /api/users/:id/access `{ profileId?, isAdm? }` | employees:edit (alterar `isAdm` só admin) |
| DELETE | /api/users/:id | employees:delete |

Ninguém altera o próprio acesso nem exclui a si mesmo; só admins mexem em outros admins.

## Configuração
- Rodar `db/migrations/001_perfis_permissoes.sql` no banco (cria `perfil`, `perfil_permissao`, `usuario.fk_perfil` e os perfis iniciais).
- `.env`: `JWT_SECRET` (obrigatório em produção, ≥ 32 caracteres) e `JWT_EXPIRES_IN` (padrão `1h`).
- Primeiro admin: veja o comentário no final do script SQL.
