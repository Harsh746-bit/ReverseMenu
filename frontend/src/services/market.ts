import { useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient, extractApiErrorMessage } from "./apiClient";
import { useToast } from "@/components";
import { useAuth } from "@/hooks/useAuth";

export async function read<T>(url: string): Promise<T> {
  return (await apiClient.get<{ data: T }>(url)).data.data;
}
export function useAction(scope: string) {
  const { pushToast } = useToast();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ url, body }: { url: string; body?: unknown }) =>
      apiClient.post(url, body),
    onSuccess: () => {
      pushToast({ type: "success", title: "Changes saved" });
      void qc.invalidateQueries({ queryKey: [scope] });
    },
    onError: (e) =>
      pushToast({ type: "error", title: extractApiErrorMessage(e) }),
  });
}
export function useRoom(scope: string) {
  const qc = useQueryClient();
  const { user } = useAuth();
  useEffect(() => {
    if (!user || import.meta.env.MODE === "test") return;
    let closed = false,
      retry = 1000,
      last = -1;
    let timer: number, socket: WebSocket, refresh: number;
    const connect = () => {
      const base =
        import.meta.env.VITE_WS_URL ||
        apiClient.defaults.baseURL!.replace(/^http/, "ws");
      socket = new WebSocket(
        base + "/ws/rooms/" + (scope === "admin" ? "admin" : "user-" + user.id),
      );
      socket.onmessage = (e) => {
        const msg = JSON.parse(e.data);
        if (msg.event !== "connection.established" && msg.version <= last)
          return;
        last = msg.version;
        retry = 1000;
        clearTimeout(refresh);
        refresh = window.setTimeout(
          () => void qc.invalidateQueries({ queryKey: [scope] }),
          200,
        );
      };
      socket.onclose = () => {
        if (!closed) {
          timer = window.setTimeout(connect, retry);
          retry = Math.min(30000, retry * 2);
        }
      };
    };
    timer=window.setTimeout(connect,0);
    return () => {
      closed = true;
      clearTimeout(timer);
      clearTimeout(refresh);
      socket?.close();
    };
  }, [qc, scope, user]);
}
export const money = (paise: number | null) =>
  paise == null
    ? "Pending"
    : new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      }).format(paise / 100);
