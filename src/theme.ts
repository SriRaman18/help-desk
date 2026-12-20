import { createTheme } from '@mui/material/styles';

// App-wide look: soft background, indigo accent, rounded corners, no ALL-CAPS.
const theme = createTheme({
  palette: {
    primary: { main: '#4f46e5' }, // indigo
    success: { main: '#059669' }, // green, used for "open"
    background: { default: '#f5f6fa', paper: '#ffffff' },
    text: { primary: '#111827', secondary: '#6b7280' },
    divider: '#eceef3',
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: '"Inter", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif',
    h4: { fontWeight: 700, letterSpacing: '-0.02em' },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiTab: {
      styleOverrides: { root: { textTransform: 'none', fontWeight: 600 } },
    },
  },
});

export default theme;
