# PHANTON VIEWER — protótipo local de contas e finanças

Execute apenas em um ambiente de desenvolvimento local com Node.js 22.13+:
```sh
node --test backend/server.test.mjs
node backend/server.mjs
```

API local em http://127.0.0.1:8787, restrita ao loopback. Não é serviço de produção e não deve ser publicado ou exposto por proxy. SQLite persiste contas e sessões em private-data/ (ou PHANTON_DATA_DIR fora da árvore pública). Use somente contas fictícias. Não há cadastro de clientes reais, recuperação de senha, verificação de e-mail, MFA ou provedor de pagamento conectado. Nenhum segredo padrão ou administrador automático. A criação de um administrador fictício usa o procedimento local descrito abaixo; produção exigirá procedimento operacional separado e auditado.

POST /api/register, POST /api/login: JSON com email e password (mínimo 12 caracteres). GET /api/me: sessão e nível efetivo. POST /api/logout: revoga sessão. GET /api/admin/finance: agrega clientes, assinaturas ativas e pagamentos por moeda e estado, exigindo papel admin. Checkout e webhook devolvem 503. Não há endpoint que conceda VIP ou registre pagamentos. Novas contas sempre FREE; campos extras de papel/plano são ignorados.

Proteções locais: hashes scrypt com salt individual; tokens aleatórios armazenados por hash; sessão de uma hora, cookie HttpOnly/SameSite=Strict; origem e Host restritos; limite global de tentativas e tamanho do JSON; SQL parametrizado. Cookie local sem Secure intencionalmente: produção exige HTTPS, Secure e revisão de CSRF, limites distribuídos, política de senhas, confirmação de e-mail, auditoria, backup, monitoramento e exclusão de dados. O limite local não é solução distribuída. SQLite é escolhido apenas para um protótipo sem contratação de infraestrutura. Produção ainda não selecionada.

Pré-requisitos comerciais: revisão de licença e políticas de terceiros; hospedagem comercial permitida; provedor contratado e aprovado pelo titular; validação de eventos assinados, idempotência, reconciliação e expiração; proteção de acesso administrativo com MFA. Nunca utilizar retorno do navegador como prova de pagamento. Separar cobrança em BRL e USD. Nenhuma movimentação financeira foi autorizada ou iniciada.

## V4: interface local

Abra http://127.0.0.1:8787 no navegador depois de iniciar o servidor. Somente endereços fictícios terminados em .invalid são aceitos. A área do cliente exibe plano efetivo e histórico próprio; a área administrativa depende da autorização verificada no servidor. A API de pagamentos permanece desativada. O servidor serve apenas três arquivos locais de interface explicitamente permitidos, não a pasta do banco. Para criar uma conta administrativa exclusivamente de teste, inicie o servidor uma vez, pare-o e execute `node backend/seed-demo-admin.mjs` com o mesmo diretório de dados. A senha aleatória aparece apenas no terminal local; não compartilhe nem reutilize. Não existe administrador automático. Não executar em banco real. O protótipo continua impróprio para produção.
