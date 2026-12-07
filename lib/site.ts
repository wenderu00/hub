import paginas from "@/data/paginas.json";

export type Pagina = {
  repo: string;
  slug: string;
  nome: string;
  descricao: string;
  tags: string[];
  url: string;
  atualizadaEm: string;
  // O components.json do projeto aponta para o registry do @mw/ui.
  usaMwds: boolean;
  // Slugs de outros projetos com que este se relaciona (campo "relaciona" do hub.json).
  relaciona: string[];
};

// Projetos em destaque, nesta ordem, acima de todos os outros. A lista mora aqui de propósito:
// nenhum repo se promove sozinho pelo hub.json.
export type Destaque = { slug: string; papel: string };

export const destaques: Destaque[] = [
  { slug: "portfolio", papel: "identidade" },
  { slug: "mwds", papel: "design system" },
];

// Endereços fixos do rodapé. As variáveis do build passam por cima, se definidas.
export const links = {
  portfolio: process.env.NEXT_PUBLIC_URL_PORTFOLIO || "https://marciowendell.com.br/",
  mwds: process.env.NEXT_PUBLIC_URL_MWDS || "https://mwds.marciowendell.com.br/",
  github: "https://github.com/wenderu00",
};

export const site = {
  nome: "Hub",
  descricao: "Projetos de Márcio Wendell: cada um no seu repositório, quase todos com o @mw/ui, ligados pelo que têm em comum.",
};

export const listaPaginas: Pagina[] = paginas;

// Separa os destaques (na ordem de `destaques`) dos demais projetos (na ordem original).
export function separarDestaques(lista: Pagina[], ordem: Destaque[] = destaques) {
  const slugs = new Set(ordem.map((d) => d.slug));
  const emDestaque = ordem.flatMap((d) => {
    const pagina = lista.find((p) => p.slug === d.slug);
    return pagina ? [{ ...pagina, papel: d.papel }] : [];
  });
  return { emDestaque, demais: lista.filter((p) => !slugs.has(p.slug)) };
}
