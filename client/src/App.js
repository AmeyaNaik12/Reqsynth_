// src/App.jsx

import { useState, useMemo, useRef } from 'react';
import axios from 'axios';

// --- Material-UI Imports ---
import {
  CssBaseline,
  ThemeProvider,
  createTheme,
  Box,
  Container,
  Typography,
  Stack,
  TextField,
  Button,
  Paper,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Alert,
  CircularProgress,
  IconButton,
  Tooltip
} from '@mui/material';
import { LoadingButton } from '@mui/lab';

// --- Material-UI Icon Imports ---
import Brightness4Icon from '@mui/icons-material/Brightness4'; // Moon icon
import Brightness7Icon from '@mui/icons-material/Brightness7'; // Sun icon
import UploadFileIcon from '@mui/icons-material/UploadFile';
import SendIcon from '@mui/icons-material/Send';
import DescriptionIcon from '@mui/icons-material/Description'; // Document icon

// Configure axios to point to your FastAPI backend
const apiClient = axios.create({
  baseURL: 'http://127.0.0.1:8000',
});

function App() {
  // --- STATE MANAGEMENT (Unchanged) ---
  const [question, setQuestion] = useState('');
  const [chatHistory, setChatHistory] = useState([]);
  const [isLoading, setIsLoading] =useState(false);
  const [selectedFiles, setSelectedFiles] = useState(null);
  const [uploadStatus, setUploadStatus] = useState({ msg: '', type: 'info' });
  const [isUploading, setIsUploading] = useState(false);
  const [processedDocs, setProcessedDocs] = useState([]);
  
  // --- STATE FOR UI THEME ---
  const [mode, setMode] = useState('dark');

  // Ref for chat window auto-scrolling
  const chatWindowRef = useRef(null);

  // --- THEME CREATION ---
  // useMemo prevents recreating the theme on every render
  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode,
          primary: {
            main: mode === 'light' ? '#1976d2' : '#90caf9', // Blue shades
          },
          background: {
            default: mode === 'light' ? '#f4f6f8' : '#121212',
            paper: mode === 'light' ? '#ffffff' : '#1e1e1e',
          },
        },
        typography: {
          fontFamily: 'Roboto, Arial, sans-serif',
          h4: {
            fontWeight: 600,
          },
        },
      }),
    [mode],
  );

  const toggleColorMode = () => {
    setMode((prevMode) => (prevMode === 'light' ? 'dark' : 'light'));
  };

  // --- HANDLER FUNCTIONS (Updated for MUI) ---

  const handleAskQuestion = async (e) => {
    e.preventDefault();
    if (!question.trim()) return;

    const userMessage = { id: `user-${Date.now()}`, type: 'user', message: question };
    // Use a function with the previous state to guarantee order
    setChatHistory(prev => [...prev, userMessage]);
    const currentQuestion = question;
    setQuestion('');
    setIsLoading(true);

    try {
      const response = await apiClient.post('/ask/', { question: currentQuestion });
      const botMessage = { id: `bot-${Date.now()}`, type: 'bot', message: response.data.response };
      setChatHistory(prev => [...prev, botMessage]);
    } catch (error) {
      console.error("Error asking question:", error);
      const detail = error.response?.data?.detail || error.message || 'An unknown error occurred.';
      const errorMessage = { id: `error-${Date.now()}`, type: 'bot', message: `Error: ${detail}` };
      setChatHistory(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      // Auto-scroll to the bottom
      setTimeout(() => {
        chatWindowRef.current?.scrollTo({ top: chatWindowRef.current.scrollHeight, behavior: 'smooth' });
      }, 100);
    }
  };

  const handleFileChange = (e) => {
    setSelectedFiles(e.target.files);
    setUploadStatus({ msg: '', type: 'info' });
  };

  const handleFileUpload = async (e) => {
    e.preventDefault();
    if (!selectedFiles || selectedFiles.length === 0) {
      setUploadStatus({ msg: 'Please select one or more files to upload.', type: 'warning' });
      return;
    }

    const formData = new FormData();
    const fileNames = [];
    for (let i = 0; i < selectedFiles.length; i++) {
      formData.append('files', selectedFiles[i]);
      fileNames.push(selectedFiles[i].name);
    }

    setIsUploading(true);
    setUploadStatus({ msg: 'Uploading...', type: 'info' });

    try {
      const response = await apiClient.post('/upload_pdfs/', formData);
      setUploadStatus({ msg: response.data.message, type: 'success' });
      setProcessedDocs(prevDocs => [...new Set([...prevDocs, ...fileNames])]); // Use Set to avoid duplicates
      setSelectedFiles(null);
      // Reset the file input visually
      document.querySelector('input[type="file"]').value = ''; 
    } catch (error) {
      console.error("Error uploading files:", error);
      const detail = error.response?.data?.detail || error.message || 'An unknown error occurred.';
      setUploadStatus({ msg: `Upload failed: ${detail}`, type: 'error' });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Box>
            <Typography variant="h4" component="h1" gutterBottom>
              ReqSynth
            </Typography>
            <Typography variant="subtitle1" color="text.secondary">
              A novel approach to Requirements Engineering
            </Typography>
          </Box>
          <Tooltip title={`Switch to ${mode === 'light' ? 'dark' : 'light'} mode`}>
            <IconButton onClick={toggleColorMode} color="inherit">
              {mode === 'dark' ? <Brightness7Icon /> : <Brightness4Icon />}
            </IconButton>
          </Tooltip>
        </Box>

        <Stack spacing={4}>
          {/* --- UPLOAD SECTION --- */}
          <Paper elevation={3} sx={{ p: 3 }}>
            <Typography variant="h5" component="h2" gutterBottom>
              1. Upload Documents
            </Typography>
            <form onSubmit={handleFileUpload}>
              <Stack direction="row" spacing={2} alignItems="center">
                <Button variant="outlined" component="label">
                  Choose Files
                  <input type="file" hidden multiple onChange={handleFileChange} accept=".pdf" />
                </Button>
                <LoadingButton
                  type="submit"
                  variant="contained"
                  loading={isUploading}
                  loadingPosition="start"
                  startIcon={<UploadFileIcon />}
                  disabled={!selectedFiles}
                >
                  Upload PDFs
                </LoadingButton>
              </Stack>
            </form>
            {selectedFiles && (
              <Typography variant="body2" sx={{ mt: 2, fontStyle: 'italic' }}>
                Selected: {Array.from(selectedFiles).map(f => f.name).join(', ')}
              </Typography>
            )}
            {uploadStatus.msg && (
              <Alert severity={uploadStatus.type} sx={{ mt: 2 }}>
                {uploadStatus.msg}
              </Alert>
            )}
            <Box mt={3}>
              <Typography variant="h6" gutterBottom>Documents Uploaded This Session</Typography>
              {processedDocs.length > 0 ? (
                <List dense>
                  {processedDocs.map((docName, index) => (
                    <ListItem key={`${docName}-${index}`}>
                      <ListItemIcon>
                        <DescriptionIcon color="primary" />
                      </ListItemIcon>
                      <ListItemText primary={docName} />
                    </ListItem>
                  ))}
                </List>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  No documents have been processed yet.
                </Typography>
              )}
            </Box>
          </Paper>

          {/* --- CHAT SECTION --- */}
          <Paper elevation={3} sx={{ p: 3, display: 'flex', flexDirection: 'column', height: '70vh' }}>
            <Typography variant="h5" component="h2" gutterBottom>
              2. Ask a Question
            </Typography>
            <Box
              ref={chatWindowRef}
              sx={{
                flexGrow: 1,
                overflowY: 'auto',
                p: 2,
                mb: 2,
                border: `1px solid ${theme.palette.divider}`,
                borderRadius: 1,
              }}
            >
              <Stack spacing={2}>
                {chatHistory.map((entry) => (
                  <Box
                    key={entry.id}
                    sx={{
                      display: 'flex',
                      justifyContent: entry.type === 'user' ? 'flex-end' : 'flex-start',
                    }}
                  >
                    <Paper
                      elevation={1}
                      sx={{
                        p: 1.5,
                        maxWidth: '70%',
                        bgcolor: entry.type === 'user' ? 'primary.main' : 'background.default',
                        color: entry.type === 'user' ? 'primary.contrastText' : 'text.primary',
                        whiteSpace: 'pre-wrap', // Preserves newlines from the bot response
                      }}
                    >
                      <Typography variant="body1">{entry.message}</Typography>
                    </Paper>
                  </Box>
                ))}
                {isLoading && (
                  <Box sx={{ display: 'flex', justifyContent: 'flex-start' }}>
                     <Paper elevation={1} sx={{ p: 1.5, display: 'inline-flex', alignItems: 'center', gap: 2, bgcolor: 'background.default' }}>
                        <CircularProgress size={20} />
                        <Typography variant="body1" sx={{ fontStyle: 'italic' }}>Thinking...</Typography>
                    </Paper>
                  </Box>
                )}
              </Stack>
            </Box>
            <form onSubmit={handleAskQuestion}>
              <Stack direction="row" spacing={1}>
                <TextField
                  fullWidth
                  variant="outlined"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Type your question here..."
                  disabled={isLoading}
                />
                <Button type="submit" variant="contained" endIcon={<SendIcon />} disabled={isLoading}>
                  Ask
                </Button>
              </Stack>
            </form>
          </Paper>
        </Stack>
      </Container>
    </ThemeProvider>
  );
}

export default App;