import { monthsBetween, normalizePoints, rankClasses, reportMonth, summarize, toCsv } from "../reportData";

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
