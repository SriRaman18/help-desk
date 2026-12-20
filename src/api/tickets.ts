// Mock API — copied from the exercise. Types live in src/types/ticket.ts.
import type { Status, Ticket } from "../types/ticket";

const tickets: Ticket[] = [
  { id: 1, title: "Printer not responding", status: "open" },
  { id: 2, title: "Update room signage", status: "open" },
  { id: 3, title: "Replace desk lamp", status: "closed" },
];

let failClosedOnce = false; // Set true to test Retry.
const showEmpty = false; // Set true to test the empty state.

export async function listTickets(status: Status): Promise<Ticket[]> {
  const shouldFail = status === "closed" && failClosedOnce;
  if (shouldFail) failClosedOnce = false;
  await new Promise((resolve) =>
    setTimeout(resolve, status === "open" ? 1000 : 200),
  );
  if (shouldFail) throw new Error("Could not load tickets");
  return showEmpty ? [] : tickets.filter((ticket) => ticket.status === status);
}
