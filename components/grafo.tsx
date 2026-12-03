"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { criarSimulacao, dimensoes, limitar, type Grafo as DadosGrafo, type No, type Posicao } from "@/lib/grafo";
import { cn } from "@/lib/utils";

function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

type Props = {
  grafo: DadosGrafo;
  // Layout calculado no build: o SVG já sai pronto no HTML, sem salto quando o JS carrega.
  layout: Record<string, Posicao>;
  busca: string;
  onTag: (tag: string) => void;
};

type Arrasto = { id: string; inicio: Posicao; moveu: boolean };

export function Grafo({ grafo, layout, busca, onTag }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const [posicoes, setPosicoes] = useState(layout);
  const [ativo, setAtivo] = useState<string | null>(null);
  const arrasto = useRef<Arrasto | null>(null);
  const simulacao = useRef<ReturnType<typeof criarSimulacao> | null>(null);
  const movimentoReduzido = useRef(false);

  useEffect(() => {
    movimentoReduzido.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    return () => {
      simulacao.current?.simulacao.stop();
    };
  }, []);

  const vizinhos = useMemo(() => {
    const mapa = new Map<string, Set<string>>(grafo.nos.map((n) => [n.id, new Set([n.id])]));
    for (const a of grafo.arestas) {
      mapa.get(a.origem)?.add(a.destino);
      mapa.get(a.destino)?.add(a.origem);
    }
    return mapa;
  }, [grafo]);

  // Acesos: o nó sob o cursor e seus vizinhos; sem cursor, o que combina com a busca; senão, todos.
  const acesos = useMemo(() => {
    if (ativo) return vizinhos.get(ativo) ?? new Set<string>();
    const termo = normalizar(busca.trim());
    if (!termo) return null;
    return new Set(grafo.nos.filter((n) => normalizar(n.busca).includes(termo)).map((n) => n.id));
  }, [ativo, busca, grafo, vizinhos]);

  const aceso = (id: string) => !acesos || acesos.has(id);

  function pontoNoSvg(evento: PointerEvent): Posicao {
    const matriz = svg.current?.getScreenCTM()?.inverse();
    if (!svg.current || !matriz) return { x: 0, y: 0 };
    const ponto = new DOMPoint(evento.clientX, evento.clientY).matrixTransform(matriz);
    return limitar({ x: ponto.x, y: ponto.y });
  }

  function iniciarArrasto(evento: PointerEvent, no: No) {
    if (evento.button !== 0) return;
    evento.currentTarget.setPointerCapture(evento.pointerId);
    arrasto.current = { id: no.id, inicio: pontoNoSvg(evento), moveu: false };
    if (movimentoReduzido.current) return;
    // A simulação do navegador parte das posições atuais e só existe depois do primeiro arrasto.
    simulacao.current?.simulacao.stop();
    const nova = criarSimulacao(grafo, posicoes);
    nova.simulacao.on("tick", () => {
      setPosicoes(Object.fromEntries(nova.nos.map((n) => [n.id, limitar({ x: n.x ?? 0, y: n.y ?? 0 })])));
    });
    simulacao.current = nova;
  }

  function mover(evento: PointerEvent) {
    const atual = arrasto.current;
    if (!atual) return;
    const ponto = pontoNoSvg(evento);
    if (!atual.moveu && Math.hypot(ponto.x - atual.inicio.x, ponto.y - atual.inicio.y) < 4) return;
    atual.moveu = true;
    const sim = simulacao.current;
    const no = sim?.nos.find((n) => n.id === atual.id);
    if (sim && no) {
      no.fx = ponto.x;
      no.fy = ponto.y;
      sim.simulacao.alphaTarget(0.3).restart();
    } else {
      setPosicoes((p) => ({ ...p, [atual.id]: ponto }));
    }
  }

  function soltar() {
    const sim = simulacao.current;
    const no = sim?.nos.find((n) => n.id === arrasto.current?.id);
    if (sim && no) {
      no.fx = null;
      no.fy = null;
      sim.simulacao.alphaTarget(0);
    }
    // O clique que encerra um arrasto não abre o projeto; o handler de clique lê isto antes.
    window.setTimeout(() => (arrasto.current = null), 0);
  }

  function aoClicar(evento: MouseEvent, no: No) {
    if (arrasto.current?.moveu) {
      evento.preventDefault();
      return;
    }
    if (no.tipo === "tag") onTag(no.rotulo.replace(/^#/, ""));
  }

  function aoTeclar(evento: KeyboardEvent, no: No) {
    if (no.tipo === "tag" && (evento.key === "Enter" || evento.key === " ")) {
      evento.preventDefault();
      onTag(no.rotulo.replace(/^#/, ""));
    }
  }

  const { largura, altura } = dimensoes;

  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${largura} ${altura}`}
      role="group"
      aria-labelledby="grafo-titulo"
      className="block h-auto w-full touch-none select-none"
      onPointerMove={mover}
      onPointerUp={soltar}
      onPointerCancel={soltar}
    >
      <title id="grafo-titulo">Grafo dos projetos e das tags que eles compartilham</title>
      <g>
        {grafo.arestas.map((a) => {
          const de = posicoes[a.origem];
          const para = posicoes[a.destino];
          if (!de || !para) return null;
          const destacada = ativo !== null && (a.origem === ativo || a.destino === ativo);
          const visivel = aceso(a.origem) && aceso(a.destino);
          return (
            <line
              key={`${a.origem}-${a.destino}`}
              x1={de.x}
              y1={de.y}
              x2={para.x}
              y2={para.y}
              strokeWidth={destacada ? 2 : 1}
              strokeDasharray={a.tipo === "tag" ? "3 4" : undefined}
              className={cn(
                "transition-opacity duration-base ease-standard",
                destacada ? "stroke-accent-line" : a.tipo === "tag" ? "stroke-line" : "stroke-line-strong",
                visivel ? "opacity-100" : "opacity-15",
              )}
            />
          );
        })}
      </g>
      <g>
        {grafo.nos.map((no) => {
          const pos = posicoes[no.id];
          if (!pos) return null;
          const acender = () => setAtivo(no.id);
          const apagar = () => setAtivo((atual) => (atual === no.id ? null : atual));
          const conteudo = (
            <>
              {/* Área de toque maior que o círculo, para arrastar e clicar com folga. */}
              <circle r={no.raio + 10} className="fill-transparent" />
              <circle
                r={no.raio}
                strokeWidth={no.tipo === "tag" ? 1.5 : 2}
                strokeDasharray={no.tipo === "tag" ? "2 2" : undefined}
                className={cn(
                  "transition-colors duration-base ease-standard",
                  no.destaque && "fill-accent stroke-accent-edge",
                  !no.destaque && no.tipo === "projeto" && (ativo === no.id ? "fill-accent stroke-accent-edge" : "fill-ink-muted stroke-ground"),
                  no.tipo === "tag" && "fill-ground stroke-ink-muted",
                )}
              />
              <text
                y={no.raio + 16}
                textAnchor="middle"
                className={cn(
                  "font-mono text-mono-xs",
                  no.destaque ? "fill-ink font-medium" : no.tipo === "tag" ? "fill-ink-muted" : "fill-ink-soft",
                )}
              >
                {no.rotulo}
              </text>
            </>
          );
          const comum = {
            transform: `translate(${pos.x} ${pos.y})`,
            className: cn(
              "cursor-pointer outline-none transition-opacity duration-base ease-standard focus-visible:[&>circle:nth-child(2)]:stroke-focus",
              aceso(no.id) ? "opacity-100" : "opacity-20",
            ),
            onPointerDown: (e: PointerEvent) => iniciarArrasto(e, no),
            onPointerEnter: acender,
            onPointerLeave: apagar,
            onFocus: acender,
            onBlur: apagar,
            onClick: (e: MouseEvent) => aoClicar(e, no),
          };
          return no.tipo === "projeto" ? (
            <a key={no.id} href={no.url} aria-label={`${no.rotulo}${no.destaque ? " (destaque)" : ""}`} {...comum}>
              {conteudo}
            </a>
          ) : (
            <g
              key={no.id}
              role="button"
              tabIndex={0}
              aria-label={`Filtrar projetos pela tag ${no.rotulo.replace(/^#/, "")}`}
              onKeyDown={(e) => aoTeclar(e, no)}
              {...comum}
            >
              {conteudo}
            </g>
          );
        })}
      </g>
    </svg>
  );
}
