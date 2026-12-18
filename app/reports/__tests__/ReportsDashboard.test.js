import { fireEvent, render, screen, within } from "@testing-library/react";
import ReportsDashboard from "../ReportsDashboard";

jest.mock("recharts", () => ({
  ...jest.requireActual("recharts"),
  ResponsiveContainer: () => null,
}));

const year = { ano_letivo: 2025 };
const point = (idTurma, nomeTurma, month, pontos, applied = true) => ({
  idTurma, nomeTurma, createdAt: `2025-${month}-15T12:00:00Z`, anoLetivo: year, pontos,
  aplicado: applied, regra: { descricao: "Organização da turma", senso: { descricao: "Ordenação" } },
});

test("shows monthly rank changes, filters the extract and distinguishes an empty month", async () => {
  const request = jest.fn()
    .mockResolvedValueOnce({ ok: true, json: async () => [
      point(1, "Turma A", "01", 8),
      point(2, "Turma B", "02", 12),
      point(1, "Turma A", "02", 9, false),
    ] })
    .mockResolvedValueOnce({ ok: true, json: async () => [
      { id: 1, nome: "Turma A", anoLetivo: year }, { id: 2, nome: "Turma B", anoLetivo: year },
    ] });
  const originalFetch = global.fetch;
  global.fetch = request;
  try {
    render(<ReportsDashboard initialMonth="2025-02" />);
    await screen.findByRole("heading", { name: "Ranking estimado" });
    const ranking = within(screen.getByRole("heading", { name: "Ranking estimado" }).closest("section"));
    expect(ranking.getByRole("link", { name: "Turma A" })).toHaveAttribute(
      "href", "/reports/1?mes=2025-02&comparar=2025-01"
    );
    expect(ranking.getByText("Subiu 1")).toBeInTheDocument();
    expect(ranking.getByText("Desceu 1")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Comparar todas" }));
    fireEvent.change(screen.getByLabelText("Medida da comparação"), { target: { value: "credit" } });
    expect(ranking.getByText("Ganhos do mês · 2 turmas")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Comparar com outra turma"), { target: { value: "2" } });
    fireEvent.click(screen.getByRole("button", { name: "Ganhos por mês" }));
    expect(within(screen.getByText("Valores por mês").closest("details")).getByText(/fevereiro de 2025: Turma A 0 pts · Turma B 12 pts/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Situação no extrato"), { target: { value: "Pendente" } });
    expect(screen.getByText("1 registro no mês selecionado")).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "Pendente" })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Mês de cadastro"), { target: { value: "2025-03" } });
    expect(screen.getByText(/Nenhum lançamento cadastrado neste mês/)).toBeInTheDocument();
  } finally {
    global.fetch = originalFetch;
  }
});

test("paginates the extract and returns to page one when filtering by class", async () => {
  const originalFetch = global.fetch;
  global.fetch = jest.fn()
    .mockResolvedValueOnce({ ok: true, json: async () => [
      ...Array.from({ length: 16 }, () => point(1, "Turma A", "02", 1)),
      point(2, "Turma B", "02", 2),
    ] })
    .mockResolvedValueOnce({ ok: true, json: async () => [
      { id: 1, nome: "Turma A", anoLetivo: year }, { id: 2, nome: "Turma B", anoLetivo: year },
    ] });
  try {
    render(<ReportsDashboard initialMonth="2025-02" />);
    await screen.findByText("Página 1 de 2 · 1–15 de 17");
    fireEvent.click(screen.getByRole("button", { name: "Próxima" }));
    expect(screen.getByText("Página 2 de 2 · 16–17 de 17")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Próxima" })).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Turma no extrato"), { target: { value: "1" } });
    expect(screen.getByText("Página 1 de 2 · 1–15 de 16")).toBeInTheDocument();
    const extract = screen.getByRole("heading", { name: "Extrato de lançamentos" }).closest("section");
    expect(within(extract).queryByText("Turma B", { selector: "td" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Anterior" })).toBeDisabled();
  } finally {
    global.fetch = originalFetch;
  }
});
