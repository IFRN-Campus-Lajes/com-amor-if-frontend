import { monthlySeries, monthsBetween, normalizePoints, rankClasses, reportInsights, reportMonth, summarize, toCsv } from "../reportData";

test("months use Fortaleza time and include months with no entries", () => {
  expect(reportMonth("2026-11-01T01:00:00Z")).toBe("2026-10");
  expect(monthsBetween("2025-12", "2026-02")).toEqual(["2025-12", "2026-01", "2026-02"]);
});

test("the extract uses current status and the ranking counts only applied points", () => {
  const points = normalizePoints([
    { idTurma: 1, createdAt: "2026-01-15", operacao: "SUM", pontos: 10, aplicado: true, matriculaAluno: "private" },
    { idTurma: 1, createdAt: "2026-02-15", operacao: "SUB", pontos: 4, aplicado: true },
    { idTurma: 2, createdAt: "2026-02-15", operacao: "SUM", pontos: 6, aplicado: true },
    { idTurma: 2, createdAt: "2026-02-15", operacao: "SUM", pontos: 20, aplicado: true, anulado: true },
    { idTurma: 2, createdAt: "2026-02-15", operacao: "SUM", pontos: 12, aplicado: false },
  ]);
  const classes = [{ id: "1", name: "A" }, { id: "2", name: "B" }, { id: "3", name: "C" }];
  expect(points[0]).not.toHaveProperty("matriculaAluno");
  expect(summarize(points)).toEqual({ credit: 16, debit: 4, balance: 12, count: 3 });
  expect(rankClasses(points, classes, "2026-01").map(row => row.balance)).toEqual([10, 0, 0]);
  expect(rankClasses(points, classes, "2026-02").map(row => row.position)).toEqual([1, 1, 3]);
});

test("CSV escapes quotes and spreadsheet formulas while preserving numeric deductions", () => {
  expect(toCsv([['Turma "A"', "=1+1", -10]])).toBe('\uFEFF"Turma ""A""";"\'=1+1";"-10"');
});

test("separates monthly credits from cumulative net points in class comparisons", () => {
  const points = [
    { id: "1", month: "2026-01", value: 10, status: "Aplicado" },
    { id: "1", month: "2026-02", value: 5, status: "Aplicado" },
    { id: "1", month: "2026-02", value: -7, status: "Aplicado" },
    { id: "2", month: "2026-02", value: 8, status: "Aplicado" },
  ];
  const series = monthlySeries(points, ["2026-01", "2026-02"], ["1", "2"]);
  expect(series[1]).toMatchObject({ ganhos0: 5, saldo0: 8, ganhos1: 8, saldo1: 8 });
});

test("identifies senses by net per class and ranks rules by gross applied credits", () => {
  const points = [
    { id: "1", sense: "Limpeza", rule: "Inspeção", value: 10, status: "Aplicado" },
    { id: "2", sense: "Limpeza", rule: "Inspeção", value: 6, status: "Aplicado" },
    { id: "1", sense: "Ordenação", rule: "Desconto", value: -3, status: "Aplicado" },
    { id: "1", sense: "Ordenação", rule: "Pendente", value: 999, status: "Pendente" },
  ];
  expect(reportInsights(points)).toEqual({
    best: { name: "Limpeza", average: 8, coverage: 2 },
    improvement: { name: "Ordenação", average: -3, coverage: 1 },
    rules: [{ name: "Inspeção", sense: "Limpeza", credit: 16, count: 2 }],
  });
});
