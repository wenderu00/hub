import { ArrowUpRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Kicker } from "@/components/ui/kicker";
import type { Pagina } from "@/lib/site";

type ProjetoEmDestaque = Pagina & { papel: string };

// Os projetos centrais (lista fixa em lib/site.ts): mesmo visual neutro dos outros cards, mas
// maiores, com tipografia maior e sempre no topo.
export function Destaques({ projetos }: { projetos: ProjetoEmDestaque[] }) {
  if (projetos.length === 0) return null;
  return (
    <ul className="grid gap-6 md:grid-cols-2">
      {projetos.map((p) => (
        <li key={p.slug} className="flex">
          <Card interactive className="w-full gap-8 p-8">
            <CardHeader className="gap-3">
              <Kicker>{`// ${p.papel}`}</Kicker>
              <CardTitle as="h3" className="text-display-md">
                <a href={p.url} className="no-underline after:absolute after:inset-0 after:content-['']">
                  {p.nome}
                </a>
              </CardTitle>
              <CardDescription className="text-lead text-ink-soft">{p.descricao}</CardDescription>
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
              <ArrowUpRight aria-hidden className="size-5" />
            </CardFooter>
          </Card>
        </li>
      ))}
    </ul>
  );
}
