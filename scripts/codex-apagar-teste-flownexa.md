Tarefa do André (dono da conta): APAGAR 1 registro DNS do teste real (já concluído) do domínio próprio do site de newsletter do NovaMail. Relatório final em português.

Use o Google Chrome por AppleScript SOMENTE na janela do Chrome **Profile 13 ("Andre zoho")**, logado na conta Cloudflare da Proton (id 7ef2450965811249288bc35188f7cbf9).
- Ache a janela listando as abas: a que tem aba em dash.cloudflare.com/7ef2450965811249288bc35188f7cbf9. Não use nenhuma outra janela nem `make new tab` em janela qualquer.
- Se não existir, abra no perfil certo: open -na "Google Chrome" --args --profile-directory="Profile 13" --new-window "https://dash.cloudflare.com/7ef2450965811249288bc35188f7cbf9/flownex.online/dns/records"
- Confira que carregou logada (aparece "flownex.online", não "Sign in"). Se pedir senha, 2FA ou captcha, NÃO digite: pare e relate.

Passo único — na zona flownex.online → DNS → Records, busque "teste-site". Deve existir exatamente 1 registro:
  CNAME teste-site.flownex.online → sites.novaemail.online, comentário "NovaMail teste site newsletter (apagar depois)".
Se for exatamente esse, APAGUE só ele (Edit → Delete → confirmar). Se o conteúdo ou o comentário forem diferentes, NÃO apague: pare e relate.
Não mexa em nenhum outro registro, zona ou configuração. Não crie token. Não rode deploy nem commit.
Depois confirme com:  dig +short CNAME teste-site.flownex.online @1.1.1.1   (deve responder vazio)
Relate o que fez e a saída do dig.
