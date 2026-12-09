Tarefa do André (dono da conta): ligar o domínio próprio dos sites de newsletter do NovaMail (Cloudflare for SaaS). Fale em português no relatório final.

Use o Google Chrome do André controlando-o por AppleScript, SOMENTE na janela do perfil correto: Chrome **Profile 13 ("Andre zoho")**, logado na conta Cloudflare da Proton (id 7ef2450965811249288bc35188f7cbf9). Zona: novaemail.online.
- NUNCA abra a Cloudflare em outra janela/perfil (as outras não estão logadas nessa conta) e nunca use `make new tab` numa janela qualquer.
- Ache a janela listando as abas por AppleScript: é a que tem uma aba em dash.cloudflare.com/7ef2450965811249288bc35188f7cbf9. Navegue SÓ nela.
- Se não houver nenhuma, abra no perfil certo: open -na "Google Chrome" --args --profile-directory="Profile 13" --new-window "https://dash.cloudflare.com/7ef2450965811249288bc35188f7cbf9/novaemail.online/ssl-tls/custom-hostnames"
- Confira antes de agir que a página carregou logada (aparece "novaemail.online" e o menu da conta, não "Sign in").

Passos:
1. Cloudflare for SaaS JÁ está disponível nessa zona (conferido 05/12: a página de Custom Hostnames mostra "Add Fallback Origin", sem pedir plano). Não clique em nada nessa página; o script define a origem.
   REGRA CUSTO ZERO: se a Cloudflare pedir cartão, forma de pagamento ou upgrade de plano pago, PARE tudo e só relate. Não aceite cobrança de nada.
   Se pedir um "fallback origin", use: sites.novaemail.online (pode pular; o script faz isso).
2. Em https://dash.cloudflare.com/profile/api-tokens crie um token "Custom token" chamado "NovaMail sites SaaS", restrito à zona novaemail.online, com exatamente estas permissões:
     Zone · SSL and Certificates · Edit
     Zone · DNS · Edit
     Zone · Workers Routes · Edit
     Zone · Zone · Read
   Salve o valor do token SOMENTE no arquivo ~/.config/novamail/cf-saas-token (sem quebra de linha extra) e rode chmod 600 nele.
   NUNCA imprima, registre ou repita o token no terminal nem no relatório.
   Se aparecer pedido de senha, código 2FA ou captcha, NÃO digite nada: pare e relate que o André precisa digitar.
3. Rode: cd ~/Projects/NOVAMAIL && bash scripts/ativar-dominios-sites.sh
   (ele confere o token, cria o DNS sites.novaemail.online, define a origem padrão, cria a rota */* do worker novamail-api e guarda CF_SAAS_TOKEN e CF_SAAS_ZONE_ID como segredos do worker). Leia o script antes de rodar.
4. Relate: o que foi feito em cada passo, a saída do script (sem segredos) e qualquer bloqueio.

Não mexa em nada além disso (não apague DNS, não altere outras zonas, não faça deploy, não faça commit).
