import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test, vi } from 'vitest';
import TicketList from './TicketList';
import { listTickets } from '../api/tickets';
import type { Status, Ticket } from '../types/ticket';

// Replace the real API with a mock so the test decides WHEN each request finishes.
vi.mock('../api/tickets', () => ({ listTickets: vi.fn() }));
const mockedListTickets = vi.mocked(listTickets);

// A promise plus the functions to finish it by hand.
type Deferred = {
  promise: Promise<Ticket[]>;
  resolve: (tickets: Ticket[]) => void;
  reject: (error: Error) => void;
};

function createDeferred(): Deferred {
  let resolve!: Deferred['resolve'];
  let reject!: Deferred['reject'];
  const promise = new Promise<Ticket[]>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const openTicket: Ticket = { id: 1, title: 'Printer not responding', status: 'open' };
const closedTicket: Ticket = { id: 3, title: 'Replace desk lamp', status: 'closed' };

// One pending request per status.
let pending: Record<Status, Deferred>;

beforeEach(() => {
  pending = { open: createDeferred(), closed: createDeferred() };
  mockedListTickets.mockReset();
  mockedListTickets.mockImplementation(status => pending[status].promise);
});

test('an older Open response does not overwrite the newer Closed results', async () => {
  const user = userEvent.setup();
  render(<TicketList />);

  // 1. Open starts loading (the default filter) and stays pending.
  expect(mockedListTickets).toHaveBeenLastCalledWith('open');

  // 2. Switch to Closed immediately, while Open is still pending.
  await user.click(screen.getByRole('tab', { name: 'Closed' }));
  expect(mockedListTickets).toHaveBeenLastCalledWith('closed');

  // 3. Closed finishes first.
  await act(async () => pending.closed.resolve([closedTicket]));
  expect(screen.getByText('Replace desk lamp')).toBeInTheDocument();

  // 4. The older Open request finishes LAST.
  //    act() waits until React has processed any state updates it causes.
  await act(async () => pending.open.resolve([openTicket]));

  // 5. Closed results must still be on screen.
  expect(screen.getByText('Replace desk lamp')).toBeInTheDocument();
  expect(screen.queryByText('Printer not responding')).not.toBeInTheDocument();
  expect(screen.getByRole('tab', { name: 'Closed' })).toHaveAttribute('aria-selected', 'true');
});

test('Retry reloads the selected status after an error', async () => {
  const user = userEvent.setup();
  render(<TicketList />);

  await user.click(screen.getByRole('tab', { name: 'Closed' }));
  await act(async () => pending.closed.reject(new Error('Could not load tickets')));
  expect(screen.getByText('Could not load tickets')).toBeInTheDocument();

  // Retry must reload 'closed' (the selected status), not 'open'.
  pending.closed = createDeferred();
  await user.click(screen.getByRole('button', { name: 'Retry' }));
  expect(mockedListTickets).toHaveBeenLastCalledWith('closed');

  await act(async () => pending.closed.resolve([closedTicket]));
  expect(screen.getByText('Replace desk lamp')).toBeInTheDocument();
});
