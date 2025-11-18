import React, { useState } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions, Button, CircularProgress, Alert
} from '@mui/material';
import { MachineProps, Priority } from '../../types';
import { useLanguage } from '../../contexts/LanguageContext';
import MachineForm from './MachineForm';

interface MachineModalProps {
  open: boolean;
  onClose: () => void;
  onMachineCreated: (newMachine: MachineProps) => void;
}

const MachineModal: React.FC<MachineModalProps> = ({ open, onClose, onMachineCreated }) => {
  const { t } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{t('machines.newMachine')}</DialogTitle>
      <DialogContent>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <MachineForm
          onSuccess={onMachineCreated}
          onClose={onClose}
          setLoading={setLoading}
          setError={setError}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button onClick={() => {
          // The submit is handled inside MachineForm
        }} variant="contained" disabled={loading}>
          {loading ? <CircularProgress size={24} /> : t('common.create')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default MachineModal;
