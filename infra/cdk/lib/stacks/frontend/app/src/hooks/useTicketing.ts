import { useEffect, useMemo, useCallback } from "react";
import { useStore } from "../store";

export interface Ticket {
  ticketId: string;
  title: string;
  description: string;
  status: "open" | "in-progress" | "resolved" | "closed";
  priority: "critical" | "high" | "medium" | "low";
  category: string;
  machineId: string;
  machineName: string;
  assignedTo?: string;
  assignedToName?: string;
  createdBy?: string;
  createdByName?: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  tags?: string[];
  notes?: Array<{ text: string; timestamp: string; author: string }>;
  entityType?: string;
}

export function useTicketing() {
  const sendMessage = useStore((s) => s.sendMessage);
  const isConnected = useStore((s) => s.isConnected);
  const tickets = useStore((s) => s.tickets) as Ticket[];

  const requestTickets = useCallback(() => {
    if (sendMessage) sendMessage({ action: "ticketing", payload: { action: "list" } });
  }, [sendMessage]);

  const createTicket = useCallback((ticket: Partial<Ticket>) => {
    if (sendMessage) sendMessage({ action: "ticketing", payload: { action: "create", payload: ticket } });
  }, [sendMessage]);

  const updateTicket = useCallback((ticketId: string, updates: any) => {
    if (sendMessage) sendMessage({ action: "ticketing", payload: { action: "update", payload: { ticketId, ...updates } } });
  }, [sendMessage]);

  const resetTickets = useCallback(() => {
    if (sendMessage) sendMessage({ action: "ticketing", payload: { action: "reset" } });
  }, [sendMessage]);

  useEffect(() => {
    if (isConnected) requestTickets();
  }, [isConnected, requestTickets]);

  useEffect(() => {
    if (!isConnected) return;
    const id = setInterval(requestTickets, 10000);
    return () => clearInterval(id);
  }, [isConnected, requestTickets]);

  const ticketList = useMemo(() =>
    [...tickets].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [tickets],
  );

  const counts = useMemo(() => ({
    total: ticketList.length,
    open: ticketList.filter((t) => t.status === "open").length,
    inProgress: ticketList.filter((t) => t.status === "in-progress").length,
    resolved: ticketList.filter((t) => t.status === "resolved").length,
    critical: ticketList.filter((t) => t.priority === "critical").length,
    high: ticketList.filter((t) => t.priority === "high").length,
    medium: ticketList.filter((t) => t.priority === "medium").length,
    low: ticketList.filter((t) => t.priority === "low").length,
  }), [ticketList]);

  return { tickets: ticketList, counts, isConnected, createTicket, updateTicket, resetTickets, refreshTickets: requestTickets };
}
