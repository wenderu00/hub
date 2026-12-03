"use client";

import { ArrowUpRight } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { Grafo } from "@/components/grafo";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { SearchInput } from "@/components/ui/search-input";
import { SectionTitle } from "@/components/ui/section-title";
import type { Grafo as DadosGrafo, Posicao } from "@/lib/grafo";
import type { Pagina } from "@/lib/site";

const data = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", year: "numeric", timeZone: "America/Fortaleza" });

function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

type Props = {
  // Projetos fora dos destaques: são os que a busca e os cards listam.
  paginas: Pagina[];
  grafo: DadosGrafo;
  layout: Record<string, Posicao>;
};

// Grafo e cards dividem a mesma busca: digitar acende os nós que combinam, e clicar numa tag
// do grafo preenche a busca.
export function Paginas({ paginas, grafo, layout }: Props) {
  const [busca, setBusca] = useState("");
  const lista = useRef<HTMLElement>(null);

  const visiveis = useMemo(() => {
    const termo = normalizar(busca.trim());
    if (!termo) return paginas;
    return paginas.filter((p) => normalizar([p.nome, p.descricao, ...p.tags].join(" ")).includes(termo));
  }, [busca, paginas]);

  function filtrarPorTag(tag: string) {
    setBusca(tag);
    lista.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <>
      {grafo.nos.length > 0 && (
        <section aria-labelledby="titulo-grafo" className="flex flex-col gap-6">
          <SectionTitle index="02" kicker="// grafo" id="titulo-grafo">
            Como se ligam
          </SectionTitle>
          <div className="overflow-hidden rounded-card border border-line bg-surface">
            <Grafo grafo={grafo} layout={layout} busca={busca} onTag={filtrarPorTag} />
          </div>
          <Legenda />
        </section>
      )}

      <section ref={lista} aria-labelledby="titulo-projetos" className="flex scroll-mt-6 flex-col gap-8">
        <SectionTitle index="03" kicker="// projetos" id="titulo-projetos">
          Todos os outros
        </SectionTitle>
        {paginas.length === 0 ? (
          <EmptyState
            title="Nenhum outro projeto no ar ainda"
            description="Crie um repo a partir do mwds-pagina, adicione a topic mwds-hub e marque o status como no-ar."
          />
        ) : (
          <>
            <SearchInput
              value={busca}
              onValueChange={setBusca}
              placeholder="Buscar por nome, descrição ou tag"
              aria-label="Buscar projetos"
              className="max-w-measure"
            />
            <p className="font-mono text-mono-xs text-ink-muted" aria-live="polite">
              {visiveis.length} de {paginas.length} {paginas.length === 1 ? "projeto" : "projetos"}
            </p>
            {visiveis.length === 0 ? (
              <EmptyState headingLevel="h3" title="Nada encontrado" description={`Nenhum projeto combina com "${busca}".`} />
            ) : (
              <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {visiveis.map((p) => (
                  <li key={p.repo} className="flex">
                    <Card interactive className="w-full">
                      <CardHeader>
                        <CardTitle>
                          <a href={p.url} className="no-underline after:absolute after:inset-0 after:content-['']">
                            {p.nome}
                          </a>
                        </CardTitle>
                        <CardDescription>{p.descricao}</CardDescription>
                      </CardHeader>
                      {p.tags.length > 0 && (
                        <CardContent className="flex flex-row flex-wrap gap-2">
                          {p.tags.map((tag) => (
                            <Badge key={tag} appearance="outline">{tag}</Badge>
                          ))}
                        </CardContent>
                      )}
                      <CardFooter className="mt-auto flex items-center justify-between font-mono text-mono-xs text-ink-muted">
                        <span>/{p.slug}/</span>
                        <span className="flex items-center gap-1">
                          {data.format(new Date(p.atualizadaEm))}
                          <ArrowUpRight aria-hidden className="size-4" />
                        </span>
                      </CardFooter>
                    </Card>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>
    </>
  );
}

function Legenda() {
  const itens = [
    { rotulo: "usa o @mw/ui", traco: undefined, classe: "stroke-line-strong" },
    { rotulo: "relacionado", traco: undefined, classe: "stroke-line-strong" },
    { rotulo: "tag em comum", traco: "3 4", classe: "stroke-line" },
  ];
  return (
    <ul className="flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-mono-xs text-ink-muted">
      <li className="flex items-center gap-2">
        <svg aria-hidden viewBox="0 0 12 12" className="size-3">
          <circle cx="6" cy="6" r="5" className="fill-accent stroke-accent-edge" />
        </svg>
        destaque
      </li>
      {itens.map((i) => (
        <li key={i.rotulo} className="flex items-center gap-2">
          <svg aria-hidden viewBox="0 0 24 4" className="h-1 w-6">
            <line x1="0" y1="2" x2="24" y2="2" strokeWidth="1.5" strokeDasharray={i.traco} className={i.classe} />
          </svg>
          {i.rotulo}
        </li>
      ))}
      <li>clique numa #tag para filtrar · arraste os nós</li>
    </ul>
  );
}
