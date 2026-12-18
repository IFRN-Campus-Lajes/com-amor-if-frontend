import { render, screen, fireEvent, within } from "@testing-library/react";
import Header from "../Header";
import { useAuth } from "../../../providers/AuthProvider";
import { usePathname } from "next/navigation";
jest.mock("../../../providers/AuthProvider", () => ({ useAuth: jest.fn() }));
jest.mock("next/navigation", () => ({ usePathname: jest.fn() }));
beforeEach(() => {
  window.matchMedia = () => ({
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  });
  usePathname.mockReturnValue("/reports/12");
});
test.each([
  [["ALUNO"], []],
  [["AVAL"], ["Lançar pontos"]],
  [
    ["COORDENADOR_CURSO", "AVAL"],
    ["Lançar pontos", "Olimpíadas"],
  ],
  [["SISTEMA"], ["Lançar pontos", "Validar pontos", "Área do Mago"]],
  [
    ["ADMINISTRADOR", "AVAL"],
    ["Lançar pontos", "Validar pontos", "Olimpíadas", "Área do Mago"],
  ],
])("ações da conta %j", (roles, actions) => {
  const logout = jest.fn();
  useAuth.mockReturnValue({
    user: {
      username: "Nome de Teste",
      roles: roles.map((role) => "ROLE_" + role),
    },
    logout,
  });
  render(<Header />);
  const toggle = screen.getByRole("button", { name: /Abrir menu/ });
  fireEvent.click(toggle);
  const panel = within(
    screen.getByRole("navigation", { name: "Menu da conta" }),
  );
  expect(panel.getAllByRole("link").map((link) => link.textContent)).toEqual([
    ...actions,
    "Sobre",
    "Regulamento",
  ]);
  fireEvent.keyDown(document, { key: "Escape" });
  expect(toggle).toHaveFocus();
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  fireEvent.click(toggle);
  fireEvent.pointerDown(document.body);
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  fireEvent.click(toggle);
  fireEvent.click(screen.getByText("Sair"));
  expect(logout).toHaveBeenCalledTimes(1);
});
test("visitante mantém o relatório de origem ao entrar", () => {
  useAuth.mockReturnValue({ user: null });
  render(<Header />);
  expect(screen.getByText("Relatórios")).toHaveAttribute(
    "aria-current",
    "page",
  );
  expect(screen.getByText("Entrar").getAttribute("href")).toContain(
    "state=%2Freports%2F12",
  );
  const trigger = screen.getByRole("button", { name: "Abrir menu" });
  expect(trigger).not.toHaveTextContent("Menu");
  fireEvent.click(trigger);
  expect(screen.queryByText("Sair")).not.toBeInTheDocument();
  fireEvent.click(screen.getAllByText("Sobre").at(-1));
  expect(trigger).toHaveAttribute(
    "aria-expanded",
    "false",
  );
});
