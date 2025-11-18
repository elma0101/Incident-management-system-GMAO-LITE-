import React, { useEffect, useMemo, useState } from 'react';
import { Box, Button, CircularProgress, List, ListItem, ListItemText, Typography, Dialog, DialogTitle, DialogContent, DialogActions, TextField, MenuItem, FormControlLabel, Checkbox } from '@mui/material';
import { gmaoApi } from '../api/gmaoApi';
import { useEmployees } from '../hooks/useGmaoApi';
import { useLanguage } from '../contexts/LanguageContext';

const RequestsPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selectedReq, setSelectedReq] = useState<any | null>(null);
  const { data: employees } = useEmployees();
  const { t } = useLanguage();
  const [form, setForm] = useState({
    technicianId: '',
    priority: 'standard',
    isUrgent: false,
    scheduledDate: '',
    estimatedDuration: 60,
    workInstructions: ''
  });

  const load = async () => {
    try {
      setLoading(true);
      const data = await gmaoApi.listRequests();
      setItems(Array.isArray(data) ? data : []);
    } catch (e: any) {
      setError(e?.message || t('requests.loadFailed'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleOpenConfirm = (req: any) => {
    setSelectedReq(req);
    setConfirmOpen(true);
  };

  const technicianOptions = useMemo(() => (employees || []).map(e => ({ id: e.id, name: e.name })), [employees]);

  const submitConfirm = async () => {
    if (!selectedReq || !form.technicianId) return;
    try {
      await gmaoApi.confirmRequest(selectedReq.id, {
        technician_id: form.technicianId,
        priority: form.priority as 'standard'|'high'|'urgent',
        is_urgent: form.isUrgent,
        estimated_duration: form.estimatedDuration,
        work_instructions: form.workInstructions || undefined,
        scheduled_date: form.scheduledDate ? new Date(form.scheduledDate).toISOString() : undefined,
      });
      setConfirmOpen(false);
      setSelectedReq(null);
      await load();
      window.dispatchEvent(new CustomEvent('navigate-section', { detail: 'tasks' }));
    } catch (e) {
      // ignore
    }
  };

  if (loading) return (
    <Box display="flex" justifyContent="center" p={4}><CircularProgress /></Box>
  );

  if (error) return (
    <Box p={3}><Typography color="error">{error}</Typography></Box>
  );

  return (
    <Box p={3}>
      <Typography variant="h4" sx={{ fontWeight: 600, mb: 2 }}>{t('requests.interventionRequests')}</Typography>
      <List>
        {items.map((req) => (
          <ListItem key={req.id} secondaryAction={
            <Button variant="contained" onClick={() => handleOpenConfirm(req)} disabled={req.status === 'confirmed'}>
              {req.status === 'confirmed' ? t('requests.confirmed') : t('requests.confirm')}
            </Button>
          }>
            <ListItemText 
              primary={req.equipment_name || t('requests.unknownEquipment')} 
              secondary={`${req.symptoms || t('requests.noSymptoms')} — ${req.status || 'submitted'}`}
            />
          </ListItem>
        ))}
      </List>

      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>{t('requests.confirmIntervention')}</DialogTitle>
        <DialogContent>
          <Box display="grid" gridTemplateColumns="1fr 1fr" gap={2} mt={1}>
            <TextField
              select
              fullWidth
              required
              label={t('requests.technician')}
              value={form.technicianId}
              onChange={(e)=>setForm(f=>({ ...f, technicianId: e.target.value }))}
            >
              {technicianOptions.map(opt => (
                <MenuItem key={opt.id} value={opt.id}>{opt.name}</MenuItem>
              ))}
            </TextField>
            <TextField
              select
              fullWidth
              label={t('requests.priority')}
              value={form.priority}
              onChange={(e)=>setForm(f=>({ ...f, priority: e.target.value }))}
            >
              <MenuItem value="standard">{t('priority.standard')}</MenuItem>
              <MenuItem value="high">{t('priority.high')}</MenuItem>
              <MenuItem value="urgent">{t('priority.urgent')}</MenuItem>
            </TextField>
            <TextField
              type="datetime-local"
              label={t('requests.schedule')}
              InputLabelProps={{ shrink: true }}
              value={form.scheduledDate}
              onChange={(e)=>setForm(f=>({ ...f, scheduledDate: e.target.value }))}
            />
            <TextField
              type="number"
              label={t('requests.estimatedDuration')}
              value={form.estimatedDuration}
              onChange={(e)=>setForm(f=>({ ...f, estimatedDuration: Number(e.target.value || 0) }))}
            />
            <FormControlLabel
              control={<Checkbox checked={form.isUrgent} onChange={(e)=>setForm(f=>({ ...f, isUrgent: e.target.checked }))} />}
              label={t('requests.markAsUrgent')}
            />
            <Box />
            <TextField
              fullWidth
              multiline
              minRows={3}
              label={t('requests.workInstructions')}
              value={form.workInstructions}
              onChange={(e)=>setForm(f=>({ ...f, workInstructions: e.target.value }))}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={()=>setConfirmOpen(false)}>{t('common.cancel')}</Button>
          <Button variant="contained" onClick={submitConfirm} disabled={!form.technicianId}>{t('requests.createWorkCard')}</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default RequestsPage;


