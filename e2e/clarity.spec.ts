import { expect, test } from "@playwright/test";

// Em localhost o Clarity nunca carrega: nenhum teste nem desenvolvimento gera dados no painel.
test("em localhost a página não chama o clarity.ms", async ({ page }) => {
  const chamadas: string[] = [];
  page.on("request", (requisicao) => {
    if (/clarity\.ms/.test(requisicao.url())) chamadas.push(requisicao.url());
  });
  await page.route(/clarity\.ms/, (rota) => rota.abort());
  await page.goto("/", { waitUntil: "load" });
  await page.waitForTimeout(500);
  expect(chamadas).toEqual([]);
  await expect(page.getByRole("contentinfo")).toContainText("Microsoft Clarity");
});
