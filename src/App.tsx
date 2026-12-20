import { Container, Typography } from '@mui/material';
import TicketList from './components/TicketList';

export default function App() {
  return (
    <Container maxWidth="sm" sx={{ py: 4 }}>
      <Typography variant="h4" component="h1" gutterBottom>
        Help-desk tickets
      </Typography>
      <TicketList />
    </Container>
  );
}
