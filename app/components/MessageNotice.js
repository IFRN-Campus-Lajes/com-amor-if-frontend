import { useEffect, useRef, useState } from "react";

const styles = {
  error: ["Erro", "border-red-300 bg-red-50 text-red-950"],
  success: ["Sucesso", "border-green-300 bg-green-50 text-green-950"],
  warning: ["Atenção", "border-amber-300 bg-amber-50 text-amber-950"],
  info: ["Aviso", "border-blue-300 bg-blue-50 text-blue-950"],
};

export default function MessageNotice({ message, type, timeout, onClose }) {
  const closeRef = useRef(onClose);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [label, colors] = styles[type] ?? styles.info;

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!timeout || hovered || focused) return;
    const timer = setTimeout(() => closeRef.current(), timeout);
    return () => clearTimeout(timer);
  }, [timeout, hovered, focused]);

  return (
    <div
      className={`pointer-events-auto flex items-start gap-3 rounded-lg border p-4 shadow-lg ${colors}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
    >
      <div className="min-w-0 flex-1 break-words text-sm" role={type === "error" ? "alert" : "status"} aria-atomic="true">
        <p className="font-semibold">{label}</p>
        <p>{message}</p>
      </div>
      <button
        type="button"
        className="rounded px-2 py-1 text-lg leading-none hover:bg-black/5 focus-visible:outline focus-visible:outline-2"
        aria-label="Fechar aviso"
        onClick={onClose}
      >
        ×
      </button>
    </div>
  );
}
