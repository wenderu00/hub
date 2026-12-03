import paginas from "@/data/paginas.json";

export type Pagina = {
  repo: string;
  nome: string;
  descricao: string;
  tags: string[];
  url: string;
  atualizadaEm: string;
};

// Endereços fixos do rodapé. Na VPS, defina no build para não apontar para o GitHub Pages.
export const links = {
  portfolio: process.env.NEXT_PUBLIC_URL_PORTFOLIO || "https://wenderu00.github.io/",
  mwds: process.env.NEXT_PUBLIC_URL_MWDS || "https://wenderu00.github.io/mwds/",
};

export const site = {
  nome: "Hub",
  descricao: "Projetos e páginas de Márcio Wendell, todos com o @mw/ui e independentes entre si.",
};

export const listaPaginas: Pagina[] = paginas;
