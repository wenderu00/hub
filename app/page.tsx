import { Destaques } from "@/components/destaques";
import { Paginas } from "@/components/paginas";
import { Footer } from "@/components/ui/footer";
import { Hero } from "@/components/ui/hero";
import { SectionTitle } from "@/components/ui/section-title";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { calcularLayout, montarGrafo } from "@/lib/grafo";
import { destaques, links, listaPaginas, separarDestaques, site } from "@/lib/site";

export default function Page() {
  const { emDestaque, demais } = separarDestaques(listaPaginas);
  // O grafo mostra todos os projetos; o layout é calculado aqui, no build, e vai pronto no HTML.
  const grafo = montarGrafo(listaPaginas, destaques);
  const layout = calcularLayout(grafo);

  return (
    <div className="flex min-h-dvh flex-col">
      <main className="flex-1">
        <Hero kicker="// hub" title="Projetos" description={site.descricao} typing="ls ~/projetos" />
        <div className="mx-auto flex max-w-content flex-col gap-20 px-6 pb-24">
          {emDestaque.length > 0 && (
            <section aria-labelledby="titulo-destaques" className="flex flex-col gap-6">
              <SectionTitle index="01" kicker="// destaques" id="titulo-destaques">
                Por onde começar
              </SectionTitle>
              <Destaques projetos={emDestaque} />
            </section>
          )}
          <Paginas paginas={demais} grafo={grafo} layout={layout} />
        </div>
      </main>
      <Footer
        copyright={`© ${new Date().getFullYear()} Márcio Wendell`}
        groups={[
          {
            title: "Links",
            links: [
              { href: links.portfolio, label: "Portfólio" },
              { href: links.mwds, label: "@mw/ui" },
              { href: links.github, label: "GitHub" },
              { href: "https://github.com/wenderu00/mwds-pagina", label: "Template de página" },
            ],
          },
        ]}
      >
        <p className="max-w-prose text-sm text-ink-muted">
          Este site não usa cookies. Usa o Microsoft Clarity, que registra cliques, rolagem e uma gravação da navegação, para entender como a página é
          usada; esses dados vão para a Microsoft.
        </p>
        <ThemeToggle className="w-fit" />
      </Footer>
    </div>
  );
}
