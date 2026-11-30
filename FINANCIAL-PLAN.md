# Planejamento financeiro — não ativo

- FREE: gratuito.
- VIP: BRL 49,90/mês ou 499,90/ano; USD 9,99/mês ou 99,90/ano.
- VIP PLUS (proposta): BRL 89,90/mês ou 899,90/ano; USD 17,99/mês ou 179,90/ano.

Antes de ativar: hospedagem compatível com comércio; revisar LGPL e política de terceiros; definir benefícios implementados, impostos, termos, privacidade, cancelamentos e reembolsos; contratar provedor de checkout hospedado autorizado; guardar segredos apenas no servidor; verificar assinatura de webhooks, idempotência, moeda/valor e status; emitir permissões VIP pelo servidor, revogar após término; testar em sandbox sem dinheiro real. Não coletar credenciais do Second Life, cartões ou dados financeiros no site estático. Nenhuma conta ou serviço pago criado. Não publicar esta prévia comercial no GitHub Pages.

## Contrato preliminar da cobrança

O catálogo de prévia usa centavos inteiros e três identificadores: free, vip, vip_plus. Aceita BRL/USD e month/year. O servidor de produção deverá manter um catálogo próprio e verificar preços do provedor; nunca confiar nos valores ou permissões do navegador. FREE não exige cobrança. A simulação não cria pedidos, contas, cookies de assinatura ou pagamentos. Nenhum dado pessoal é solicitado.

Estados planejados: pending, active, past_due, canceled, expired, refunded. Só conceder benefícios pagos mediante confirmação autenticada do provedor e período de validade; tratar duplicidade, eventos fora de ordem, estorno e cancelamento. Permissões devem ser verificadas pelo servidor. Não confiar em redirecionamento de sucesso. Acesso essencial e atualizações de segurança não dependem de pagamento.

## Próxima etapa: seleção do provedor

Avaliar Mercado Pago para BRL e provedor compatível com USD para vendas internacionais. Confirmar taxas, disponibilidade da conta do titular, países, métodos recorrentes, tratamento fiscal, reembolso, renovação e cancelamento antes de contratar. Nenhuma integração ou promessa de aceitação de método de pagamento foi ativada.

Referências oficiais: https://docs.github.com/pt/site-policy/github-terms/github-terms-for-additional-products-and-features ; https://secondlife.com/corporate/third-party-viewers ; https://www.mercadopago.com.br/developers/pt/docs/subscriptions/overview .
