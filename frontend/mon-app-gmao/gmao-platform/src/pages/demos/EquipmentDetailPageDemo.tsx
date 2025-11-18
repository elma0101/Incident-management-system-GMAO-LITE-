import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { Box, Typography, Paper } from '@mui/material';
import EquipmentDetailPage from '../EquipmentDetailPage';
import { LanguageProvider } from '../../contexts/LanguageContext';

const theme = createTheme();

const EquipmentDetailPageDemo: React.FC = () => {
  return (
    <ThemeProvider theme={theme}>
      <LanguageProvider>
        <BrowserRouter>
          <Box sx={{ p: 3 }}>
            <Paper sx={{ p: 2, mb: 3 }}>
              <Typography variant="h4" gutterBottom>
                Equipment Detail Page Demo
              </Typography>
              <Typography variant="body1" color="text.secondary">
                This demo shows the EquipmentDetailPage component with comprehensive equipment information,
                including technical specifications, maintenance history, image gallery, documents, and 
                troubleshooting information.
              </Typography>
            </Paper>
            
            <EquipmentDetailPage />
          </Box>
        </BrowserRouter>
      </LanguageProvider>
    </ThemeProvider>
  );
};

export default EquipmentDetailPageDemo;