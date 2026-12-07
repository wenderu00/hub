# hub

Porta de entrada de todos os projetos: fica em https://hub.marciowendell.com.br e lista cada projeto com o link certo. Feito com o [@mw/ui](https://mwds.marciowendell.com.br/) v0.22.1, como os projetos.

## Como uma página entra no hub

O hub não guarda lista nenhuma. A cada build, `scripts/coletar-paginas.mjs`:

1. busca na API do GitHub os repos de `wenderu00` com a topic **`mwds-hub`** (arquivados ficam de fora);
2. lê o `hub.json` da branch padrão de cada um;
3. mantém só os que têm `"status": "no-ar"`;
4. grava `data/paginas.json`, ordenado pelo último push.

### O `hub.json` de cada projeto

```json
{
  "status": "no-ar",
  "nome": "Portfólio",
  "descricao": "Quem sou e o que faço.",
  "tags": ["pessoal"],
  "slug": "portfolio"
}
```

`slug` (opcional) é o nome do projeto no endereço; sem ele, vale o nome do repo. Use quando o nome do repo não serve de subdomínio. `url` (opcional) força um link exato e passa por cima de tudo, como no portfólio, que fica na raiz (`https://marciowendell.com.br/`).

### De onde sai o link de cada card

1. `url` do `hub.json`, se existir;
2. o modelo `HUB_URL_PADRAO`, com `{slug}` trocado pelo slug. Sem a variável, vale `https://{slug}.marciowendell.com.br/`.

Cada subdomínio precisa de um CNAME no Registro.br e de um bloco no Caddyfile do repo [`vps`](https://github.com/wenderu00/vps).

## Links entre os projetos

O build publica a lista em `/paginas.json` (mesmo formato de `data/paginas.json`, com CORS liberado). Qualquer projeto pode ler esse arquivo para montar menu ou rodapé com links para os outros, sem guardar URL nenhuma no próprio código:

```ts
const projetos = await fetch("https://hub.marciowendell.com.br/paginas.json").then((r) => r.json());
```

## Rodar na VPS

O workflow `Publicar imagem para a VPS` gera `ghcr.io/wenderu00/hub:latest`: só nginx servindo o `out/`, sem Node.

Configure em **Settings > Secrets and variables > Actions**:

| Tipo | Nome | Para quê |
|---|---|---|
| Variable | `HUB_URL_PADRAO` | modelo dos links (opcional, ver acima) |
| Variable | `URL_PORTFOLIO`, `URL_MWDS` | links fixos do rodapé (opcionais) |
| Secret | `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY` | se existirem, o workflow entra por SSH e atualiza o container sozinho |

O compose, o Caddyfile e as rotas da VPS ficam no repo [`vps`](https://github.com/wenderu00/vps), clonado em `~/vps` no servidor. O hub é o serviço `hub` de lá e responde em `hub.marciowendell.com.br`. O deploy deste workflow só faz `docker compose pull hub && up -d hub` nessa pasta.

## Quando o hub atualiza

O workflow `Publicar imagem para a VPS` roda:

- em todo push na `main`;
- todo dia às 06:17 (horário de Brasília), para pegar páginas novas ou alteradas;
- na mão, pela aba Actions (**Run workflow**);
- por `repository_dispatch` com o tipo `pagina-atualizada`, se um dia você quiser que as páginas avisem o hub na hora (exige um token pessoal com acesso a este repo guardado como secret na página).

## Configurar

1. Crie o repo `hub` e suba este código.
2. Configure as variáveis e os secrets da seção "Rodar na VPS". O `GITHUB_TOKEN` padrão do Actions basta para a busca.

## Desenvolver

```bash
npm install
npm run dev
npm run check
```

Sem acesso à API, o script avisa e usa `data/paginas.exemplo.json`, então dá para mexer no visual offline. Para consultar a API localmente sem esbarrar no limite de requisições, exporte um `GITHUB_TOKEN`.

Testes de ponta a ponta, depois do `npm run build`: `npx playwright install chromium` uma vez, depois `npm run e2e`. Cobrem o Microsoft Clarity (`components/ui/clarity.tsx`, do registry `@marcio`): nada carrega em localhost, e no projeto `producao` o domínio aponta para o servidor local, com o `clarity.ms` interceptado, sem mandar dados.

Variáveis opcionais: `HUB_OWNER` (padrão `wenderu00`) e `HUB_TOPIC` (padrão `mwds-hub`).
