"use client";

import { createContext, useCallback, useState } from "react";
import MessageNotice from "../app/components/MessageNotice";

export const MessageContext = createContext(null);

export function MessageProvider({ children }) {
  const [entries, setEntries] = useState([]);

  const register = useCallback(entry => {
    setEntries(previous => [...previous, entry]);
    return () => setEntries(previous => previous.filter(item => item !== entry));
  }, []);

  const dismiss = useCallback((type, message) => {
    const matches = entry => entry.type === type && entry.message === message;
    setEntries(previous => previous.filter(entry => !matches(entry)));
    entries.filter(matches).forEach(entry => entry.onClose());
  }, [entries]);

  const visible = new Map();
  for (const entry of entries) {
    const key = JSON.stringify([entry.type, entry.message]);
    if (!visible.has(key)) visible.set(key, entry);
  }


  return (
    <MessageContext.Provider value={register}>
      {children}
      <div className="pointer-events-none fixed inset-x-4 top-4 z-[90] mx-auto flex max-w-sm flex-col gap-2">
        {[...visible].map(([key, entry]) => (
          <MessageNotice key={key} {...entry} onClose={() => dismiss(entry.type, entry.message)} />
        ))}
      </div>
    </MessageContext.Provider>
  );
}
