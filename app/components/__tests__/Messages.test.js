import { act, fireEvent, render, screen } from "@testing-library/react";
import { MessageProvider } from "../../../providers/MessageProvider";
import MessageBox from "../MessageBox";
import Modal from "../Modal";

test("deduplicates concurrent errors and clears messages when their source unmounts", () => {
  const closeFirst = jest.fn();
  const closeSecond = jest.fn();
  const { container, rerender } = render(
    <MessageProvider>
      <MessageBox type="error" message="Sem conexão" onClose={closeFirst} />
      <MessageBox type="error" message="Sem conexão" onClose={closeSecond} />
      <MessageBox type="warning" message="Confira o bimestre" />
    </MessageProvider>
  );

  expect(container.querySelector('[aria-hidden="true"]')).toBeNull();
  expect(screen.getAllByRole("alert")).toHaveLength(1);
  expect(screen.getByRole("status")).toHaveTextContent("Confira o bimestre");
  fireEvent.click(screen.getAllByRole("button", { name: "Fechar aviso" })[0]);
  expect(closeFirst).toHaveBeenCalledTimes(1);
  expect(closeSecond).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();

  rerender(<MessageProvider />);
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
});

test("announces success without stealing focus and pauses dismissal while focused", () => {
  jest.useFakeTimers();
  try {
    const { container, rerender } = render(<MessageProvider><button>Salvar</button>{null}</MessageProvider>);
    const trigger = screen.getByRole("button", { name: "Salvar" });
    trigger.focus();
    rerender(
      <MessageProvider>
        <button>Salvar</button>
        <MessageBox type="success" message="Salvo" timeout={1000} />
      </MessageProvider>
    );

    expect(trigger).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent("Salvo");
    const progress = container.querySelector('[aria-hidden="true"]');
    expect(progress).toHaveStyle({ animationPlayState: "running" });
    act(() => jest.advanceTimersByTime(400));
    act(() => screen.getByRole("button", { name: "Fechar aviso" }).focus());
    expect(progress).toHaveStyle({ animationPlayState: "paused" });
    act(() => jest.advanceTimersByTime(1000));
    expect(screen.getByRole("status")).toBeInTheDocument();
    act(() => trigger.focus());
    act(() => jest.advanceTimersByTime(599));
    expect(screen.getByRole("status")).toBeInTheDocument();
    act(() => jest.advanceTimersByTime(1));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  } finally {
    jest.useRealTimers();
  }
});

test("focuses Cancel on opening a confirmation and restores focus when it closes", () => {
  const onClose = jest.fn();
  const { rerender } = render(<button>Excluir</button>);
  const trigger = screen.getByRole("button", { name: "Excluir" });
  trigger.focus();
  rerender(<><button>Excluir</button><Modal title="Excluir registro" isOpen onClose={onClose} /></>);
  expect(screen.getByRole("dialog", { name: "Excluir registro" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Cancelar" })).toHaveFocus();
  fireEvent.keyDown(document.activeElement, { key: "Escape" });
  expect(onClose).toHaveBeenCalledTimes(1);
  rerender(<button>Excluir</button>);
  expect(trigger).toHaveFocus();
});
