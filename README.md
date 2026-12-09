# Byte & Com Informática

Site institucional da Byte & Com Informática, loja de computadores e notebooks novos e usados em Sorocaba. A página apresenta a vitrine de produtos, os serviços de assistência técnica e atalhos para conversar com a equipe pelo WhatsApp.

## O que você encontra

- Vitrine de computadores e notebooks com detalhes em modal e contato direto por WhatsApp.
- Apresentação dos serviços de manutenção, formatação e upgrade.
- Painel administrativo protegido por login para cadastrar e gerenciar produtos no servidor Node.js.
- Versão pública de portfólio publicada pelo GitHub Pages a partir de `docs/`.

## Executar localmente

É necessário ter Node.js instalado. Na pasta do projeto, execute:

```sh
npm start
```

Abra [http://localhost:3000](http://localhost:3000). No primeiro acesso a [http://localhost:3000/admin.html](http://localhost:3000/admin.html), configure o usuário e a senha do administrador.

O painel grava as credenciais e os produtos na pasta `data/`. Essa pasta está ignorada pelo Git e não é enviada ao GitHub.

## GitHub Pages

O GitHub Pages publica a vitrine estática da pasta `docs/` da branch `main`. Para recriar os arquivos da vitrine após editar o site, execute `node scripts/build-pages.js` e envie as alterações, incluindo a pasta `docs/`. A página usa os produtos de demonstração em [`products.json`](products.json) quando o servidor Node não está disponível.

O Pages não executa o servidor Node.js. Por isso, o painel administrativo e o cadastro dinâmico ficam disponíveis somente quando o projeto roda em um servidor Node.js. Para atualizar a vitrine estática publicada, atualize `products.json` e envie a alteração ao repositório. Não coloque senhas, credenciais nem dados privados nesse arquivo.

## Contato da loja

- WhatsApp: [(15) 99625-5515](https://wa.me/5515996255515)
- Endereço: Rua Natal, 65 · Jardim Paulistano · Sorocaba, SP
- Site: [bytecomnet.com.br](https://bytecomnet.com.br)

## Tecnologias

HTML, CSS e JavaScript no site público; Node.js no servidor e no painel administrativo.
