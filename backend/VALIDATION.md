# Validação local do portal V4/V5 — 30/11/2026

Ambiente isolado Linux, Node.js 22.16.0, SQLite experimental. Os blobs do servidor, teste V4 e três arquivos de interface foram conferidos pelo SHA-1 Git contra o checkpoint V4. O teste V4 passou (1 suíte, 1 teste). O teste ampliado V5 também passou (1 suíte, 1 teste com múltiplas asserções); blob executado: 42c0514ffd336f69895a8326b0fbe704fbc98915.

Cobertura: cadastro fictício, login e logout, rejeição de origem, senha inválida, cadastro duplicado, tentativa de autoconcessão de admin/VIP, proteção da API financeira, histórico autenticado, transições de plano FREE/VIP/VIP PLUS, expiração, cancelamento, atraso e estorno, valores fictícios BRL e USD separados, checkout e webhook desativados. Dados foram inseridos exclusivamente no banco temporário de teste, sem conexão com provedor. A sintaxe JavaScript do servidor, testes e interface foi verificada.

Teste de navegador tentado via Chromium/Playwright: bloqueado pelo ambiente (ERR_BLOCKED_BY_ADMINISTRATOR na navegação loopback). Interface visual e fluxo de navegador ainda não validados. Não confundir os testes de API com aceitação comercial, auditoria de segurança ou integração de pagamentos. Nenhuma publicação ou cobrança real.

O backend continua restrito ao laboratório local, não deve ser implantado no GitHub Pages. Antes de produção: hospedagem comercial compatível, autenticação e MFA, revisão de segurança e privacidade, provedor aprovado, sandbox de pagamentos, verificação de webhooks e reconciliação, termos e revisão de licença/políticas Second Life.
