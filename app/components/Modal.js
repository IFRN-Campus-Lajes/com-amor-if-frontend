"use client";

import { useId } from "react";
import useModalAccessibility from "../hooks/useModalAccessibility";

export default function Modal({ isOpen, ...props }) {
  return isOpen ? <OpenModal {...props} /> : null;
}

function OpenModal({ title, children, onClose, onSave, isSaving = false, confirmLabel = "Confirmar", destructive = false }) {
  const titleId = useId();
  const dialogRef = useModalAccessibility(() => { if (!isSaving) onClose(); });

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-gray-900 bg-opacity-50">
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={titleId} className="max-h-[calc(100vh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-lg bg-white shadow-lg">
        <div className="px-4 py-2 border-b">
          <h2 id={titleId} className="text-lg font-semibold text-gray-700">{title}</h2>
        </div>
        <div className="p-4">{children}</div>
        <div className="flex justify-end px-4 py-2 border-t">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="px-4 py-2 mr-2 text-sm font-medium text-gray-700 bg-gray-200 rounded hover:bg-gray-300"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={isSaving}
            className={`rounded px-4 py-2 text-sm font-medium text-white ${destructive ? "bg-red-700 hover:bg-red-800" : "bg-green-700 hover:bg-green-800"}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
