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
import '../styles/TicketList.css';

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
        <Box className="state-centered">
          <CircularProgress size={32} thickness={4} aria-label="Loading tickets" />
          <Typography variant="body2" className="state-hint">
            Loading tickets…
          </Typography>
        </Box>
      );
    }

    if (error) {
      return (
        <Alert
          severity="error"
          variant="outlined"
          className="error-alert"
          action={
            <Button color="error" variant="contained" size="small" disableElevation onClick={handleRetry}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      );
    }

    if (tickets.length === 0) {
      return (
        <Box className="state-centered">
          <Typography className="state-title">No {status} tickets.</Typography>
          <Typography variant="body2" className="state-hint">
            {status === 'open' ? 'All caught up. Nothing needs attention.' : 'Nothing has been closed yet.'}
          </Typography>
        </Box>
      );
    }

    return (
      <List disablePadding>
        {tickets.map((ticket, index) => (
          // key stays ticket.id (stable); the visible number is just the position.
          <ListItem key={ticket.id} className="ticket-row">
            <span className="ticket-serial">{index + 1}</span>
            <ListItemText primary={ticket.title} className="ticket-title" />
            <Chip
              label={ticket.status === 'open' ? 'Open' : 'Closed'}
              size="small"
              icon={<span className="status-dot" />}
              className={`status-chip status-${ticket.status}`}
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
        className="status-tabs"
      >
        <Tab label="Open" value="open" disableRipple />
        <Tab label="Closed" value="closed" disableRipple />
      </Tabs>
      <Box className="ticket-content">{renderContent()}</Box>
    </>
  );
}
