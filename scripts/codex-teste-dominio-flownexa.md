Tarefa do André (dono da conta): criar 1 registro DNS para o teste real do domínio próprio do site de newsletter do NovaMail. Relatório final em português.

Use o Google Chrome por AppleScript SOMENTE na janela do Chrome **Profile 13 ("Andre zoho")**, logado na conta Cloudflare da Proton (id 7ef2450965811249288bc35188f7cbf9).
- Ache a janela listando as abas: a que tem aba em dash.cloudflare.com/7ef2450965811249288bc35188f7cbf9. Não use nenhuma outra janela nem `make new tab` em janela qualquer.
- Se não existir, abra no perfil certo: open -na "Google Chrome" --args --profile-directory="Profile 13" --new-window "https://dash.cloudflare.com/7ef2450965811249288bc35188f7cbf9/flownex.online/dns/records"
- Confira que carregou logada (aparece "flownex.online", não "Sign in"). Se pedir senha, 2FA ou captcha, NÃO digite: pare e relate.

Passo único — na zona flownex.online → DNS → Records, adicione:
  Tipo: CNAME
  Nome: teste-site
  Destino (Target): sites.novaemail.online
  Proxy: DESLIGADO (nuvem cinza, "DNS only")
  TTL: Auto
  Comentário: NovaMail teste site newsletter (apagar depois)

Antes de salvar, confira que não existe outro registro chamado teste-site. Se existir, NÃO altere: pare e relate.
Não mexa em nenhum outro registro, zona ou configuração. Não crie token. Não rode deploy nem commit.

Depois de salvar, confirme com:  dig +short CNAME teste-site.flownex.online @1.1.1.1   (deve responder sites.novaemail.online.)
Relate o que fez e a saída do dig.
