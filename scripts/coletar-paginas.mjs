// Monta data/paginas.json com as páginas do hub: repos do dono com a topic mwds-hub
// e hub.json com status "no-ar". Roda antes de todo build (prebuild).
// Também publica a mesma lista em public/paginas.json, para os outros projetos montarem
// a navegação entre si sem guardar URL nenhuma no próprio código.
import { existsSync, copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const owner = process.env.HUB_OWNER ?? "wenderu00";
const topic = process.env.HUB_TOPIC ?? "mwds-hub";
// Modelo do link de cada projeto; {slug} vira o slug do hub.json (ou o nome do repo).
// Exemplos: "http://203.0.113.10/{slug}/" (caminhos na VPS) ou "https://{slug}.seudominio.com/".
// Vazio: usa o Website do repo ou, sem ele, o endereço do GitHub Pages.
const modeloUrl = process.env.HUB_URL_PADRAO?.trim() ?? "";
const destino = new URL("../data/paginas.json", import.meta.url);
const exemplo = new URL("../data/paginas.exemplo.json", import.meta.url);
const publico = new URL("../public/paginas.json", import.meta.url);

function slugDe(repo, dados) {
  return typeof dados.slug === "string" && dados.slug ? dados.slug : repo.name;
}

function urlDe(repo, dados) {
  if (typeof dados.url === "string" && dados.url) return dados.url;
  const slug = slugDe(repo, dados);
  if (modeloUrl) return modeloUrl.replaceAll("{slug}", slug);
  return repo.homepage || `https://${owner}.github.io/${repo.name}/`;
}

function publicar(texto) {
  mkdirSync(new URL("../public/", import.meta.url), { recursive: true });
  writeFileSync(publico, texto);
}

const headers = { accept: "application/vnd.github+json", "user-agent": `${owner}-hub` };
if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

async function json(url) {
  const resposta = await fetch(url, { headers });
  if (!resposta.ok) throw new Error(`${resposta.status} em ${url}`);
  return resposta.json();
}

async function ficha(repo) {
  const url = `https://raw.githubusercontent.com/${repo.full_name}/${repo.default_branch}/hub.json`;
  const resposta = await fetch(url, { headers: { "user-agent": headers["user-agent"] } });
  if (!resposta.ok) {
    console.warn(`! ${repo.name}: sem hub.json (${resposta.status}), ignorado`);
    return null;
  }
  try {
    return await resposta.json();
  } catch {
    console.warn(`! ${repo.name}: hub.json inválido, ignorado`);
    return null;
  }
}

// Lê um arquivo da branch padrão do repo; null se não existir ou não for JSON válido.
async function arquivoJson(repo, caminho) {
  const url = `https://raw.githubusercontent.com/${repo.full_name}/${repo.default_branch}/${caminho}`;
  const resposta = await fetch(url, { headers: { "user-agent": headers["user-agent"] } });
  if (!resposta.ok) return null;
  try {
    return await resposta.json();
  } catch {
    return null;
  }
}

// O projeto usa o @mw/ui quando o components.json aponta para um registry do mwds.
async function usaMwds(repo) {
  const config = await arquivoJson(repo, "components.json");
  const registries = config && typeof config.registries === "object" ? Object.values(config.registries ?? {}) : [];
  return registries.some((r) => JSON.stringify(r).includes("mwds"));
}

async function coletar() {
  const busca = await json(`https://api.github.com/search/repositories?q=${encodeURIComponent(`user:${owner} topic:${topic} archived:false`)}&per_page=100`);
  const paginas = [];
  for (const repo of busca.items) {
    const dados = await ficha(repo);
    if (!dados || dados.status !== "no-ar") continue;
    paginas.push({
      repo: repo.name,
      slug: slugDe(repo, dados),
      nome: String(dados.nome ?? repo.name),
      descricao: String(dados.descricao ?? repo.description ?? ""),
      tags: Array.isArray(dados.tags) ? dados.tags.slice(0, 5).map(String) : [],
      url: urlDe(repo, dados),
      atualizadaEm: repo.pushed_at,
      usaMwds: await usaMwds(repo),
      // Slugs de outros projetos com que este se relaciona (arestas manuais do grafo).
      relaciona: Array.isArray(dados.relaciona) ? dados.relaciona.slice(0, 10).map(String) : [],
    });
  }
  paginas.sort((a, b) => b.atualizadaEm.localeCompare(a.atualizadaEm));
  return paginas;
}

try {
  const paginas = await coletar();
  const texto = `${JSON.stringify(paginas, null, 2)}\n`;
  writeFileSync(destino, texto);
  publicar(texto);
  console.log(`✓ ${paginas.length} página(s) no hub${modeloUrl ? `, links em ${modeloUrl}` : ""}`);
} catch (erro) {
  // No CI a falha precisa aparecer; localmente, sem rede, o build segue com o que houver.
  if (process.env.CI) throw erro;
  console.warn(`! Não consegui consultar o GitHub (${erro.message}).`);
  if (!existsSync(destino)) {
    copyFileSync(exemplo, destino);
    console.warn("  Usando data/paginas.exemplo.json.");
  } else {
    console.warn("  Mantendo o data/paginas.json atual.");
  }
  publicar(readFileSync(destino, "utf8"));
}
