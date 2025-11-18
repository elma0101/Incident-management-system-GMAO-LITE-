import React, { useState } from 'react';
import { Box, Paper, Typography, CircularProgress, Alert } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import MachineForm from '../components/machines/MachineForm';
import { useLanguage } from '../contexts/LanguageContext';
import { MachineProps } from '../types';

const CreateMachinePage: React.FC = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSuccess = (newMachine: MachineProps) => {
    console.log('Machine created successfully:', newMachine);
    navigate('/machines');
  };

  const handleClose = () => {
    navigate('/machines');
  };

  return (
    <Box p={3}>
      <Typography variant="h4" sx={{ fontWeight: 600, mb: 2 }}>
        {t('machines.createTitle')}
      </Typography>
      <Paper sx={{ p: 3 }}>
        <MachineForm
          onSuccess={handleSuccess}
          onClose={handleClose}
        />
      </Paper>
    </Box>
  );
};

export default CreateMachinePage;