import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  List,
  ListItem,
  ListItemText,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import { listTickets } from '../api/tickets';
import type { Status, Ticket } from '../types/ticket';

// Owns the state and the data fetching for the screen.
export default function TicketList() {
  const [status, setStatus] = useState<Status>('open');
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState<boolean>(true); // first load starts on mount
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState<number>(0);

  // User actions: show the loader straight away, then the effect fetches.
  function handleStatusChange(newStatus: Status) {
    setStatus(newStatus);
    setLoading(true);
    setError(null);
  }

  function handleRetry() {
    setRetryCount(count => count + 1); // same status, so the selected one reloads
    setLoading(true);
    setError(null);
  }

  // Runs on first render, whenever the filter changes, and when Retry is clicked.
  useEffect(() => {
    // Each request gets its own flag. When status changes, React runs the
    // cleanup below for the *previous* request, so its late result is ignored.
    let ignore = false;

    listTickets(status)
      .then(result => {
        if (ignore) return; // stale response: a newer filter is selected
        setTickets(result);
      })
      .catch((err: unknown) => {
        if (ignore) return;
        setError(err instanceof Error ? err.message : 'Something went wrong');
      })
      .finally(() => {
        if (ignore) return;
        setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [status, retryCount]);

  function renderContent() {
    if (loading) {
      return (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress aria-label="Loading tickets" />
        </Box>
      );
    }

    if (error) {
      return (
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" onClick={handleRetry}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      );
    }

    if (tickets.length === 0) {
      return <Typography color="text.secondary">No {status} tickets.</Typography>;
    }

    return (
      <List>
        {tickets.map(ticket => (
          <ListItem key={ticket.id} divider>
            <ListItemText primary={ticket.title} />
            <Chip
              label={ticket.status}
              color={ticket.status === 'open' ? 'primary' : 'default'}
              size="small"
            />
          </ListItem>
        ))}
      </List>
    );
  }

  return (
    <>
      {/* Tabs are never disabled: users can switch while a request is pending. */}
      <Tabs
        value={status}
        onChange={(_event, newStatus: Status) => handleStatusChange(newStatus)}
        aria-label="Ticket status filter"
      >
        <Tab label="Open" value="open" />
        <Tab label="Closed" value="closed" />
      </Tabs>
      <Box sx={{ mt: 2 }}>{renderContent()}</Box>
    </>
  );
}
