"use client";

import { useContext, useEffect, useRef, useState } from "react";
import { MessageContext } from "../../providers/MessageProvider";
import MessageNotice from "./MessageNotice";

export default function MessageBox({ message, type = "info", onClose, timeout }) {
  const register = useContext(MessageContext);
  const closeRef = useRef(onClose);
  const [dismissedMessage, setDismissedMessage] = useState(null);
  const duration = timeout ?? (type === "success" ? 5000 : 0);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!register || !message || dismissedMessage === message) return;
    return register({
      message, type, timeout: duration,
      onClose: () => {
        setDismissedMessage(message);
        closeRef.current?.();
      },
    });
  }, [register, message, type, duration, dismissedMessage]);

  useEffect(() => {
    setDismissedMessage(null);
  }, [message, type]);

  if (register || !message || dismissedMessage === message) return null;

  return (
    <MessageNotice message={message} type={type} timeout={duration} onClose={() => {
      setDismissedMessage(message);
      onClose?.();
    }} />
  );
}

export function MessageBoxes({ messages, onDismiss }) {
  return Object.entries(messages).map(([type, message]) => (
    <MessageBox key={type} type={type} message={message} onClose={() => onDismiss(type)} />
  ));
}
