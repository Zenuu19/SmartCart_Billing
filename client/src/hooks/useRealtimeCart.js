import { useEffect } from "react";
import { socket } from "../services/socket";

export function useRealtimeCart(trolleyId, onCartChanged) {
  useEffect(() => {
    if (!trolleyId) return undefined;

    socket.emit("trolley:join", trolleyId);

    const handler = (payload) => {
      if (!payload?.trolleyId || payload.trolleyId === trolleyId) {
        onCartChanged(payload);
      }
    };

    socket.on("cartitems:changed", handler);

    // Fallback polling keeps UI fresh even when socket or Mongo change stream events are unavailable.
    const pollInterval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        onCartChanged({ source: "polling" });
      }
    }, 3000);

    return () => {
      socket.off("cartitems:changed", handler);
      window.clearInterval(pollInterval);
    };
  }, [trolleyId, onCartChanged]);
}
