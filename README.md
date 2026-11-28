# J.A.R.V.I.S. — Roblox Assistant

Projeto web responsivo preparado para deploy na Vercel.

## O que está incluído

- Interface futurista escura em azul/ciano, adaptada para celular e computador.
- Chat com conversas separadas, busca no histórico e histórico local no navegador.
- Envio de imagens PNG, JPG e WebP (até 5 MB; reduzidas no navegador).
- Atalhos para Luau, VFX, animação R6/R15 e modelagem.
- Endpoint serverless `/api/chat` usando a OpenAI Responses API.
- Chave da API mantida exclusivamente em variáveis de ambiente do servidor; nenhum segredo está incluído neste repositório.
- Código de acesso adicional configurado como variável de ambiente.
- PWA básica com manifest, ícone e service worker.

## Limitações atuais

- O histórico fica no navegador atual; não sincroniza entre aparelhos nem tem conta de usuário.
- Pesquisa web real não está integrada. O assistente deve pedir autorização antes de pesquisa, mas nesta versão não existe ferramenta de pesquisa conectada.
- Não existe conexão direta com Roblox Studio, Studio Mobi, Blender ou MCP.
- O modo local/Ollama não está incluído nesta versão Vercel.
- O código de acesso é uma proteção simples compartilhada, não substitui autenticação completa, rate limiting ou controle de uso.
- A Vercel não deve ser usada para guardar um banco SQLite local persistente.

## Publicação na Vercel

1. Importe este repositório na Vercel.
2. Em **Project Settings → Environment Variables**, configure no servidor:
   - `OPENAI_API_KEY`: sua chave secreta da API OpenAI. **Não a coloque neste repositório nem no navegador.**
   - `OPENAI_MODEL`: identificador de modelo disponível na sua conta da API.
   - `JARVIS_ACCESS_CODE`: código longo e exclusivo para o acesso ao J.A.R.V.I.S.
3. Faça um deploy (ou novo deploy depois de alterar variáveis).
4. Abra o endereço `*.vercel.app`, clique na engrenagem e informe o código de acesso definido por você.

Nenhum valor de segredo ou chave foi adicionado ao código do projeto. Os valores acima devem ser cadastrados diretamente nas variáveis de ambiente privadas da Vercel.

## Segurança e custos

A API da OpenAI pode gerar cobranças separadas da assinatura do ChatGPT. Um responsável deve revisar a conta, os limites e a cobrança antes de ativar a chave. Não cole a chave em `index.html`, `app.js`, mensagens, prints ou repositório. A chave deve existir apenas nas variáveis secretas da Vercel.

O endpoint exige `JARVIS_ACCESS_CODE`, mas essa proteção não é autenticação profissional. Para uso público, acrescente autenticação por usuário, rate limiting e monitoramento de gastos.

## Teste local

É possível testar a interface estática abrindo `index.html`, mas as chamadas `/api/...` só funcionarão em ambiente compatível com as funções serverless da Vercel. Para testar o projeto completo localmente, use a CLI oficial da Vercel e configure as variáveis de ambiente localmente sem compartilhar o arquivo `.env`.## NEXUS-ORION
Atualização de identidade do projeto em andamento.
