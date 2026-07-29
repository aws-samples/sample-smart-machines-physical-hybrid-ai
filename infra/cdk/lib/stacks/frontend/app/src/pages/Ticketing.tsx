import { useState, useEffect } from "react";
import {
  Badge,
  Box,
  Button,
  Cards,
  ColumnLayout,
  Container,
  ContentLayout,
  FormField,
  Header,
  Input,
  Modal,
  Select,
  SpaceBetween,
  StatusIndicator,
  Textarea,
  TextFilter,
} from "@cloudscape-design/components";
import { useTicketing, Ticket } from "../hooks/useTicketing";
import { useLocation } from "react-router-dom";

function priorityColor(p: string): "red" | "blue" | "grey" | "green" {
  switch (p) {
    case "critical": return "red";
    case "high": return "red";
    case "medium": return "blue";
    case "low": return "grey";
    default: return "grey";
  }
}

function statusType(s: string): "success" | "in-progress" | "warning" | "error" | "stopped" {
  switch (s) {
    case "open": return "warning";
    case "in-progress": return "in-progress";
    case "resolved": return "success";
    case "closed": return "stopped";
    default: return "stopped";
  }
}

const PRIORITY_OPTIONS = [
  { value: "critical", label: "Critical" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

const STATUS_OPTIONS = [
  { value: "open", label: "Open" },
  { value: "in-progress", label: "In Progress" },
  { value: "resolved", label: "Resolved" },
];

const CATEGORY_OPTIONS = [
  { value: "engine", label: "Engine" },
  { value: "coolant-system", label: "Coolant System" },
  { value: "hydraulic-system", label: "Hydraulic System" },
  { value: "oil-system", label: "Oil System" },
  { value: "fuel-system", label: "Fuel System" },
  { value: "track-system", label: "Track System" },
  { value: "multi-system", label: "Multi-System" },
  { value: "other", label: "Other" },
];

export default function Ticketing() {
  const { tickets, counts, isConnected, createTicket, updateTicket, resetTickets, refreshTickets } = useTicketing();
  const location = useLocation();
  const [filter, setFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [newNote, setNewNote] = useState("");

  // Create form state
  const [createTitle, setCreateTitle] = useState("");
  const [createDesc, setCreateDesc] = useState("");
  const [createPriority, setCreatePriority] = useState(PRIORITY_OPTIONS[2]);
  const [createCategory, setCreateCategory] = useState(CATEGORY_OPTIONS[0]);
  const [createMachine, setCreateMachine] = useState("");

  // Pre-fill from alert navigation
  useEffect(() => {
    const fromAlert = (location.state as any)?.fromAlert;
    if (fromAlert) {
      setCreateTitle(fromAlert.title || "");
      setCreateDesc(fromAlert.description || "");
      setCreateMachine(fromAlert.machineName || "");
      setCreatePriority(PRIORITY_OPTIONS.find((o) => o.value === fromAlert.priority) || PRIORITY_OPTIONS[2]);
      setCreateCategory(CATEGORY_OPTIONS.find((o) => o.value === fromAlert.category) || CATEGORY_OPTIONS[0]);
      setShowCreate(true);
      // Clear state so refresh doesn't re-open
      window.history.replaceState({}, "");
    }
  }, [location.state]);

  const filtered = tickets.filter((t) => {
    if (statusFilter && t.status !== statusFilter) return false;
    if (filter) {
      const q = filter.toLowerCase();
      return t.title.toLowerCase().includes(q) || t.machineId?.toLowerCase().includes(q) || t.category?.toLowerCase().includes(q);
    }
    return true;
  });

  const handleCreate = () => {
    createTicket({
      title: createTitle,
      description: createDesc,
      priority: createPriority.value as any,
      category: createCategory.value,
      machineId: createMachine.toLowerCase(),
      machineName: createMachine,
    });
    setShowCreate(false);
    setCreateTitle("");
    setCreateDesc("");
  };

  const handleStatusChange = (ticketId: string, newStatus: string) => {
    updateTicket(ticketId, { status: newStatus });
    if (selectedTicket?.ticketId === ticketId) {
      setSelectedTicket({ ...selectedTicket, status: newStatus as any });
    }
  };

  const handleAddNote = () => {
    if (!selectedTicket || !newNote.trim()) return;
    updateTicket(selectedTicket.ticketId, { newNote: { text: newNote, author: "User" } });
    setNewNote("");
    setTimeout(refreshTickets, 500);
  };

  return (
    <ContentLayout header={
      <Header variant="h1" counter={`(${counts.total})`}
        actions={
          <SpaceBetween direction="horizontal" size="xs">
            <Button onClick={refreshTickets} iconName="refresh">Refresh</Button>
            <Button onClick={resetTickets}>Reset Demo Data</Button>
            <Button variant="primary" onClick={() => setShowCreate(true)}>Create Ticket</Button>
          </SpaceBetween>
        }
      >
        Ticketing
      </Header>
    }>
      <SpaceBetween size="l">
        {/* Summary */}
        <Container>
          <ColumnLayout columns={6}>
            <div onClick={() => setStatusFilter(null)} style={{ cursor: "pointer" }}>
              <Box variant="awsui-key-label">Total</Box>
              <Box variant="h2">{counts.total}</Box>
            </div>
            <div onClick={() => setStatusFilter("open")} style={{ cursor: "pointer" }}>
              <StatusIndicator type="warning">Open: {counts.open}</StatusIndicator>
            </div>
            <div onClick={() => setStatusFilter("in-progress")} style={{ cursor: "pointer" }}>
              <StatusIndicator type="in-progress">In Progress: {counts.inProgress}</StatusIndicator>
            </div>
            <div onClick={() => setStatusFilter("resolved")} style={{ cursor: "pointer" }}>
              <StatusIndicator type="success">Resolved: {counts.resolved}</StatusIndicator>
            </div>
            <div>
              <StatusIndicator type="error">Critical: {counts.critical}</StatusIndicator>
            </div>
            <div>
              <StatusIndicator type={isConnected ? "success" : "error"}>
                {isConnected ? "Connected" : "Disconnected"}
              </StatusIndicator>
            </div>
          </ColumnLayout>
        </Container>

        {/* Filter */}
        <TextFilter filteringText={filter} onChange={({ detail }) => setFilter(detail.filteringText)} filteringPlaceholder="Search tickets..." />

        {/* Ticket Cards */}
        <Cards
          items={filtered}
          cardDefinition={{
            header: (t) => (
              <SpaceBetween direction="horizontal" size="xs" alignItems="center">
                <Box fontWeight="bold">{t.title}</Box>
              </SpaceBetween>
            ),
            sections: [
              {
                id: "status",
                content: (t) => (
                  <SpaceBetween direction="horizontal" size="xs">
                    <Badge color={priorityColor(t.priority)}>{t.priority}</Badge>
                    <StatusIndicator type={statusType(t.status)}>{t.status}</StatusIndicator>
                    <Box variant="small" color="text-body-secondary">{t.category}</Box>
                  </SpaceBetween>
                ),
              },
              {
                id: "desc",
                content: (t) => (
                  <Box variant="p" color="text-body-secondary" fontSize="body-s">
                    {t.description?.substring(0, 150)}{t.description?.length > 150 ? "..." : ""}
                  </Box>
                ),
              },
              {
                id: "meta",
                content: (t) => (
                  <SpaceBetween direction="horizontal" size="l">
                    <Box variant="small">{t.machineName}</Box>
                    <Box variant="small" color="text-body-secondary">{new Date(t.createdAt).toLocaleDateString()}</Box>
                    {t.assignedToName && <Box variant="small">→ {t.assignedToName}</Box>}
                    <Button variant="inline-link" onClick={() => setSelectedTicket(t)}>View</Button>
                  </SpaceBetween>
                ),
              },
            ],
          }}
          empty={
            <Box textAlign="center" padding="l">
              <Box variant="h4">No tickets</Box>
              <Box variant="p" color="text-body-secondary">Click "Reset Demo Data" to load sample tickets.</Box>
            </Box>
          }
        />
      </SpaceBetween>

      {/* Create Modal */}
      <Modal visible={showCreate} onDismiss={() => setShowCreate(false)} header="Create Ticket"
        footer={<Box float="right"><SpaceBetween direction="horizontal" size="xs">
          <Button onClick={() => setShowCreate(false)}>Cancel</Button>
          <Button variant="primary" onClick={handleCreate} disabled={!createTitle}>Create</Button>
        </SpaceBetween></Box>}
      >
        <SpaceBetween size="m">
          <FormField label="Title"><Input value={createTitle} onChange={({ detail }) => setCreateTitle(detail.value)} /></FormField>
          <FormField label="Description"><Textarea value={createDesc} onChange={({ detail }) => setCreateDesc(detail.value)} rows={3} /></FormField>
          <ColumnLayout columns={2}>
            <FormField label="Priority"><Select selectedOption={createPriority} onChange={({ detail }) => setCreatePriority(detail.selectedOption as any)} options={PRIORITY_OPTIONS} /></FormField>
            <FormField label="Category"><Select selectedOption={createCategory} onChange={({ detail }) => setCreateCategory(detail.selectedOption as any)} options={CATEGORY_OPTIONS} /></FormField>
          </ColumnLayout>
          <FormField label="Machine"><Input value={createMachine} onChange={({ detail }) => setCreateMachine(detail.value)} placeholder="Excavator-001" /></FormField>
        </SpaceBetween>
      </Modal>

      {/* Detail Modal */}
      <Modal visible={!!selectedTicket} onDismiss={() => setSelectedTicket(null)} header={selectedTicket?.title || ""}
        size="large"
        footer={<Box float="right"><Button onClick={() => setSelectedTicket(null)}>Close</Button></Box>}
      >
        {selectedTicket && (
          <SpaceBetween size="m">
            <ColumnLayout columns={3}>
              <div>
                <Box variant="awsui-key-label">Status</Box>
                <Select
                  selectedOption={STATUS_OPTIONS.find((o) => o.value === selectedTicket.status) || STATUS_OPTIONS[0]}
                  onChange={({ detail }) => handleStatusChange(selectedTicket.ticketId, detail.selectedOption.value!)}
                  options={STATUS_OPTIONS}
                />
              </div>
              <div>
                <Box variant="awsui-key-label">Priority</Box>
                <Badge color={priorityColor(selectedTicket.priority)}>{selectedTicket.priority}</Badge>
              </div>
              <div>
                <Box variant="awsui-key-label">Machine</Box>
                <Box>{selectedTicket.machineName}</Box>
              </div>
            </ColumnLayout>

            <div>
              <Box variant="awsui-key-label">Description</Box>
              <Box variant="p">{selectedTicket.description}</Box>
            </div>

            {selectedTicket.tags && selectedTicket.tags.length > 0 && (
              <div>
                <Box variant="awsui-key-label">Tags</Box>
                <SpaceBetween direction="horizontal" size="xs">
                  {selectedTicket.tags.map((tag) => <Badge key={tag} color="blue">{tag}</Badge>)}
                </SpaceBetween>
              </div>
            )}

            <div>
              <Box variant="awsui-key-label">Notes</Box>
              <SpaceBetween size="xs">
                {(selectedTicket.notes || []).map((n, i) => (
                  <Container key={i}>
                    <Box variant="small" fontWeight="bold">{n.author} — {new Date(n.timestamp).toLocaleString()}</Box>
                    <Box variant="p">{n.text}</Box>
                  </Container>
                ))}
                <SpaceBetween direction="horizontal" size="xs">
                  <Input value={newNote} onChange={({ detail }) => setNewNote(detail.value)} placeholder="Add a note..." />
                  <Button onClick={handleAddNote} disabled={!newNote.trim()}>Add</Button>
                </SpaceBetween>
              </SpaceBetween>
            </div>
          </SpaceBetween>
        )}
      </Modal>
    </ContentLayout>
  );
}
