import React, { useState } from 'react';
import { TextField, Select, MenuItem, FormControl, InputLabel, CircularProgress, Alert, Button, Box } from '@mui/material';
import { gmaoApi } from '../../api/gmaoApi';
import { MachineProps, Priority } from '../../types';
import { useLanguage } from '../../contexts/LanguageContext';

interface MachineFormProps {
  onSuccess: (newMachine: MachineProps) => void;
  onClose: () => void;
}

const MachineForm: React.FC<MachineFormProps> = ({ onSuccess, onClose }) => {
  const { t } = useLanguage();
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    code: '',
    costCenter: '',
    classificationType: '',
    manufacturer: '',
    installationDate: '',
    priority: 'standard' as Priority,
    location: '',
    status: 'operational'
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name as string]: value }));
  };

  const handleSelectChange = (name: string) => (event: any) => {
    setFormData(prev => ({ ...prev, [name]: event.target.value as string }));
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const newMachineData: Partial<MachineProps> = {
        name: formData.name,
        type: formData.classificationType,
        location: formData.location,
        status: formData.status,
        manufacturer: formData.manufacturer,
        installationDate: formData.installationDate ? new Date(formData.installationDate) : undefined,
        code: formData.code,
        priority: formData.priority,
      };
      const createdMachine = await gmaoApi.createEquipment(newMachineData);
      onSuccess(createdMachine);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('machines.errorCreating'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <TextField
        name="name"
        label={t('machines.title')}
        value={formData.name}
        onChange={handleChange}
        fullWidth
        margin="dense"
        required
      />
      <TextField
        name="description"
        label={t('machines.description')}
        value={formData.description}
        onChange={handleChange}
        fullWidth
        margin="dense"
      />
      <TextField
        name="code"
        label={t('machines.code')}
        value={formData.code}
        onChange={handleChange}
        fullWidth
        margin="dense"
      />
      <TextField
        name="manufacturer"
        label={t('machines.manufacturer')}
        value={formData.manufacturer}
        onChange={handleChange}
        fullWidth
        margin="dense"
      />
      <TextField
        name="installationDate"
        label={t('machines.installationDate')}
        type="date"
        value={formData.installationDate}
        onChange={handleChange}
        fullWidth
        margin="dense"
        InputLabelProps={{ shrink: true }}
      />
      
      <FormControl fullWidth margin="dense">
        <InputLabel>{t('machines.priority')}</InputLabel>
        <Select
          name="priority"
          value={formData.priority}
          onChange={handleSelectChange('priority')}
          label={t('machines.priority')}
        >
          <MenuItem value="standard">{t('priority.standard')}</MenuItem>
          <MenuItem value="high">{t('priority.high')}</MenuItem>
          <MenuItem value="urgent">{t('priority.urgent')}</MenuItem>
        </Select>
      </FormControl>
      <Box mt={2} display="flex" justifyContent="flex-end">
        <Button onClick={onClose} sx={{ mr: 2 }} disabled={submitting}>{t('common.cancel')}</Button>
        <Button type="submit" variant="contained" disabled={submitting}>
          {submitting ? <CircularProgress size={24} /> : t('common.create')}
        </Button>
      </Box>
    </form>
  );
};

export default MachineForm;
