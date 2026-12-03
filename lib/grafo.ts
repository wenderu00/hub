import { forceCenter, forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY, type SimulationLinkDatum, type SimulationNodeDatum } from "d3-force";
import type { Destaque, Pagina } from "@/lib/site";

// Grafo dos projetos no estilo do Obsidian: um nó por projeto, um nó por tag compartilhada
// e arestas de "usa o @mw/ui", "tem a tag" e "relaciona" (declarada no hub.json).

export type TipoNo = "projeto" | "tag";
export type TipoAresta = "usa-mwds" | "tag" | "relaciona";

export type No = {
  id: string;
  tipo: TipoNo;
  rotulo: string;
  // Texto usado pela busca para acender ou apagar o nó.
  busca: string;
  url?: string;
  destaque: boolean;
  raio: number;
};

export type Aresta = { origem: string; destino: string; tipo: TipoAresta };

export type Grafo = { nos: No[]; arestas: Aresta[] };

export type Posicao = { x: number; y: number };

export const dimensoes = { largura: 960, altura: 540, margem: 48 };

const raio = { destaque: 14, projeto: 7, tag: 5 };

const idTag = (tag: string) => `tag:${tag}`;

export function montarGrafo(paginas: Pagina[], destaques: Destaque[]): Grafo {
  const emDestaque = new Set(destaques.map((d) => d.slug));
  const slugs = new Set(paginas.map((p) => p.slug));

  const nos: No[] = paginas.map((p) => ({
    id: p.slug,
    tipo: "projeto",
    rotulo: p.nome,
    busca: [p.nome, p.descricao, ...p.tags].join(" "),
    url: p.url,
    destaque: emDestaque.has(p.slug),
    raio: emDestaque.has(p.slug) ? raio.destaque : raio.projeto,
  }));

  // Só viram nó as tags que ligam dois ou mais projetos; tag de um projeto só é ruído.
  const contagem = new Map<string, number>();
  for (const p of paginas) for (const t of new Set(p.tags)) contagem.set(t, (contagem.get(t) ?? 0) + 1);
  const tags = [...contagem].filter(([, n]) => n >= 2).map(([t]) => t).sort();
  for (const t of tags) nos.push({ id: idTag(t), tipo: "tag", rotulo: `#${t}`, busca: t, destaque: false, raio: raio.tag });

  const arestas: Aresta[] = [];
  const vistas = new Set<string>();
  const ligar = (origem: string, destino: string, tipo: TipoAresta) => {
    if (origem === destino) return;
    const chave = [origem, destino].sort().join("|");
    if (vistas.has(chave)) return;
    vistas.add(chave);
    arestas.push({ origem, destino, tipo });
  };

  const tagsCompartilhadas = new Set(tags);
  for (const p of paginas) {
    if (p.usaMwds && slugs.has("mwds")) ligar(p.slug, "mwds", "usa-mwds");
    for (const destino of p.relaciona) if (slugs.has(destino)) ligar(p.slug, destino, "relaciona");
    for (const t of p.tags) if (tagsCompartilhadas.has(t)) ligar(p.slug, idTag(t), "tag");
  }

  return { nos, arestas };
}

type NoSimulado = SimulationNodeDatum & { id: string; raio: number; folga: number };
type ArestaSimulada = SimulationLinkDatum<NoSimulado> & { tipo: TipoAresta };

const distancia: Record<TipoAresta, number> = { "usa-mwds": 190, relaciona: 170, tag: 100 };

// Meia largura aproximada do rótulo em mono (text-mono-xs), para os rótulos não se encostarem.
const folgaDoRotulo = (rotulo: string) => rotulo.length * 3.8 + 10;

// Simulação de forças com as posições opcionais de partida. Usada no build (layout inicial,
// determinístico) e no navegador (arrastar um nó reaquece a mesma simulação).
export function criarSimulacao(grafo: Grafo, inicio?: Record<string, Posicao>) {
  const { largura, altura } = dimensoes;
  const nos: NoSimulado[] = grafo.nos.map((n) => ({
    id: n.id,
    raio: n.raio,
    folga: Math.max(n.raio + 26, folgaDoRotulo(n.rotulo)),
    ...inicio?.[n.id],
  }));
  const arestas: ArestaSimulada[] = grafo.arestas.map((a) => ({ source: a.origem, target: a.destino, tipo: a.tipo }));
  const simulacao = forceSimulation(nos)
    .force("ligacao", forceLink<NoSimulado, ArestaSimulada>(arestas).id((n) => n.id).distance((a) => distancia[a.tipo]).strength(0.6))
    .force("carga", forceManyBody<NoSimulado>().strength(-700))
    .force("colisao", forceCollide<NoSimulado>((n) => n.folga).strength(0.9))
    .force("centro", forceCenter(largura / 2, altura / 2))
    // Puxões leves para o centro mantêm componentes soltos dentro da moldura.
    .force("x", forceX(largura / 2).strength(0.02))
    .force("y", forceY(altura / 2).strength(0.08))
    .stop();
  return { simulacao, nos };
}

export function limitar({ x, y }: Posicao): Posicao {
  const { largura, altura, margem } = dimensoes;
  return { x: Math.min(largura - margem, Math.max(margem, x)), y: Math.min(altura - margem, Math.max(margem, y)) };
}

export function calcularLayout(grafo: Grafo): Record<string, Posicao> {
  const { simulacao, nos } = criarSimulacao(grafo);
  simulacao.tick(300);
  return Object.fromEntries(nos.map((n) => [n.id, limitar({ x: Math.round(n.x ?? 0), y: Math.round(n.y ?? 0) })]));
}
