export type Status = 'open' | 'closed';

export type Ticket = { id: number; title: string; status: Status };
