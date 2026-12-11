import { fireEvent, render, screen, within } from "@testing-library/react";
import ReportsDashboard from "../ReportsDashboard";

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
    expect(ranking.getByText("Subiu 1")).toBeInTheDocument();
    expect(ranking.getByText("Desceu 1")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Situação no extrato"), { target: { value: "Pendente" } });
    expect(screen.getByText("1 registros no mês selecionado")).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "Pendente" })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Mês de cadastro"), { target: { value: "2025-03" } });
    expect(screen.getByText(/Nenhum lançamento cadastrado neste mês/)).toBeInTheDocument();
  } finally {
    global.fetch = originalFetch;
  }
});
