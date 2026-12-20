import { Box, Container, Paper, Typography } from '@mui/material';
import TicketList from './components/TicketList';
import './styles/App.css';

export default function App() {
  return (
    <Box className="page">
      <Container maxWidth="sm">
        <Typography variant="h4" component="h1" className="page-title">
          Help-desk tickets
        </Typography>

        <Paper elevation={0} className="card">
          <TicketList />
        </Paper>
      </Container>
    </Box>
  );
}
