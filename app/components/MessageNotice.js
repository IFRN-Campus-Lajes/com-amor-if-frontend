import { useEffect, useRef, useState } from "react";

const styles = {
  error: ["Erro", "border-red-300 bg-red-50 text-red-950"],
  success: ["Sucesso", "border-green-300 bg-green-50 text-green-950"],
  warning: ["Atenção", "border-amber-300 bg-amber-50 text-amber-950"],
  info: ["Aviso", "border-blue-300 bg-blue-50 text-blue-950"],
};

export default function MessageNotice({ message, type, timeout, onClose }) {
  const closeRef = useRef(onClose);
  const elapsed = useRef(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = hovered || focused;
  const [label, colors] = styles[type] ?? styles.info;

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!timeout || paused) return;
    const startedAt = Date.now();
    const timer = setTimeout(() => closeRef.current(), Math.max(0, timeout - elapsed.current));
    return () => {
      clearTimeout(timer);
      elapsed.current += Date.now() - startedAt;
    };
  }, [timeout, paused]);

  return (
    <div
      className={`pointer-events-auto relative flex items-start overflow-hidden rounded-md border p-4 shadow-lg ${colors}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
    >
      {type === "success" && timeout > 0 && (
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1 origin-left bg-green-600 motion-reduce:hidden"
          style={{
            animation: `success-countdown ${timeout}ms linear forwards`,
            animationPlayState: paused ? "paused" : "running",
          }}
        />
      )}
      <div className="min-w-0 flex-1 break-words text-sm leading-relaxed" role={type === "error" ? "alert" : "status"} aria-atomic="true">
        <p><span className="sr-only">{label}. </span>{message}</p>
      </div>
      <button
        type="button"
        className="ml-4 rounded px-1 text-lg leading-none hover:bg-black/5 focus-visible:outline focus-visible:outline-2"
        aria-label="Fechar aviso"
        onClick={onClose}
      >
        ×
      </button>
    </div>
  );
}
