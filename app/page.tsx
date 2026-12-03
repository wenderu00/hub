import { Footer } from "@/components/ui/footer";
import { Hero } from "@/components/ui/hero";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Paginas } from "@/components/paginas";
import { links, listaPaginas, site } from "@/lib/site";

export default function Page() {
  return (
    <div className="flex min-h-dvh flex-col">
      <main className="flex-1">
        <Hero kicker="// hub" title="Páginas" description={site.descricao} typing="ls ~/paginas" />
        <section aria-label="Lista de páginas" className="mx-auto max-w-content px-6 pb-24">
          <Paginas paginas={listaPaginas} />
        </section>
      </main>
      <Footer
        copyright={`© ${new Date().getFullYear()} Márcio Wendell`}
        groups={[
          {
            title: "Links",
            links: [
              { href: links.portfolio, label: "Portfólio" },
              { href: links.mwds, label: "@mw/ui" },
              { href: "https://github.com/wenderu00/mwds-pagina", label: "Template de página" },
            ],
          },
        ]}
      >
        <ThemeToggle className="w-fit" />
      </Footer>
    </div>
  );
}
