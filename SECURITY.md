# Política de Segurança — NEXUS-ORION

## 1. Proteção de Credenciais e Variáveis de Ambiente
- **Nenhuma chave de API, segredo OAuth, token ou senha** deve ser armazenada no código-fonte ou enviada ao repositório.
- O arquivo `.gitignore` bloqueia `.env`, `.env.*` (mantendo apenas `.env.example`), `.data/`, `.aistudio/` e `.playwright-cli/`.
- Todas as chaves (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `GOOGLE_MAPS_API_KEY`, `*_CLIENT_SECRET`, `NEXUS_SESSION_SECRET`, `NEXUS_ACCESS_CODE`, `NEXUS_CREATOR_PASSCODE`) permanecem exclusivamente no servidor (`process.env`).

## 2. Autenticação, Sessões e OAuth
- Sessões de usuário utilizam tokens assinados com HMAC-SHA256 em cookies `HttpOnly`, `SameSite=None`, `Secure` e `Partitioned` (em HTTPS), com verificação de `sessionVersion` no servidor.
- Senhas locais são armazenadas com `crypto.scryptSync` e salt aleatório individual por usuário.
- Fluxos OAuth (Google, GitHub, Discord) usam PKCE (`S256`) + `state` anti-CSRF validado no servidor e troca de código exclusivamente server-side.
- Requisições mutáveis (`POST`/`DELETE`) validam `Origin` contra `Host` / `X-Forwarded-Host` contra CSRF.

## 3. Conta Exclusiva do Criador e Emblemas
- A conta exclusiva de Criador é vinculada no backend ao e-mail `fellipealvesdossantosreidelas@gmail.com` somente após autenticação e verificação confiável (OAuth com e-mail verificado ou `NEXUS_CREATOR_PASSCODE` no servidor).
- Nenhum usuário comum pode ativar, copiar ou falsificar o emblema de Criador ou o selo oficial de Verificado via cliente.

## 4. Controles Recomendados no GitHub (Proprietário)
1. Manter o repositório como **Privado** em `Settings > General`.
2. Ativar **Branch Protection Rules** na branch `main`: exigir Pull Request, bloquear `force-push` e bloquear exclusão da branch, e exigir o status check `ci / build-and-test`.
3. Manter **Dependabot alerts**, **Dependabot security updates**, **Secret scanning** e **Push protection** ativos em `Settings > Code security and analysis`.
4. Revisar colaboradores aplicando o princípio do **menor privilégio**.

## 5. Relato de Vulnerabilidades
Caso identifique qualquer falha de segurança ou exposição acidental de credenciais, revogue imediatamente a chave afetada e reporte diretamente ao criador pelo e-mail:
**fellipealvesdossantosreidelas@gmail.com**
