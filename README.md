# hub

Porta de entrada de todos os projetos: fica na raiz da VPS e lista cada projeto com o link certo. Também é publicado em `https://wenderu00.github.io/hub/`. Feito com o [@mw/ui](https://wenderu00.github.io/mwds/) v0.22.1, como os projetos.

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

`slug` (opcional) é o nome do projeto no endereço; sem ele, vale o nome do repo. Use quando o nome do repo não serve de caminho, como no portfólio (`wenderu00.github.io`). `url` (opcional) força um link exato e passa por cima de tudo.

### De onde sai o link de cada card

1. `url` do `hub.json`, se existir;
2. o modelo `HUB_URL_PADRAO`, com `{slug}` trocado pelo slug: `http://IP/{slug}/` para caminhos na VPS, `https://{slug}.seudominio.com/` para subdomínios;
3. sem modelo, o **Website** do repo;
4. sem Website, `https://wenderu00.github.io/<repo>/`.

Trocar de IP para domínio é mudar só a variável `HUB_URL_PADRAO`.

## Links entre os projetos

O build publica a lista em `/paginas.json` (mesmo formato de `data/paginas.json`, com CORS liberado). Qualquer projeto pode ler esse arquivo para montar menu ou rodapé com links para os outros, sem guardar URL nenhuma no próprio código:

```ts
const projetos = await fetch("https://SEU-HUB/paginas.json").then((r) => r.json());
```

## Rodar na VPS

O workflow `Publicar imagem para a VPS` gera `ghcr.io/wenderu00/hub:latest`: só nginx servindo o `out/`, sem Node.

Configure em **Settings > Secrets and variables > Actions**:

| Tipo | Nome | Para quê |
|---|---|---|
| Variable | `HUB_URL_PADRAO` | modelo dos links (ver acima) |
| Variable | `URL_PORTFOLIO`, `URL_MWDS` | links fixos do rodapé (opcionais) |
| Secret | `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY` | se existirem, o workflow entra por SSH e atualiza o container sozinho |

Na VPS, o serviço no `~/sites/docker-compose.yml`:

```yaml
  hub:
    image: ghcr.io/wenderu00/hub:latest
    restart: unless-stopped
    networks: [web]
```

E no `Caddyfile`, o hub responde na raiz (o `handle` sem caminho fica por último):

```
:80 {
    handle_path /portfolio/* {
        reverse_proxy portfolio:80
    }
    handle {
        reverse_proxy hub:80
    }
}
```

Lembre: com caminhos, cada projeto precisa ser construído com o `basePath` do próprio caminho (`NEXT_PUBLIC_BASE_PATH=/portfolio`). Com subdomínios, não.

## Quando o hub atualiza

O workflow `Publicar no GitHub Pages` roda:

- em todo push na `main`;
- todo dia às 06:17 (horário de Brasília), para pegar páginas novas ou alteradas;
- na mão, pela aba Actions (**Run workflow**);
- por `repository_dispatch` com o tipo `pagina-atualizada`, se um dia você quiser que as páginas avisem o hub na hora (exige um token pessoal com acesso a este repo guardado como secret na página).

## Configurar

1. Crie o repo `hub` e suba este código.
2. Em **Settings > Pages**, escolha **Source: GitHub Actions**.
3. Pronto. O `GITHUB_TOKEN` padrão do Actions basta para a busca.

## Desenvolver

```bash
npm install
npm run dev
npm run check
```

Sem acesso à API, o script avisa e usa `data/paginas.exemplo.json`, então dá para mexer no visual offline. Para consultar a API localmente sem esbarrar no limite de requisições, exporte um `GITHUB_TOKEN`.

Variáveis opcionais: `HUB_OWNER` (padrão `wenderu00`) e `HUB_TOPIC` (padrão `mwds-hub`).
