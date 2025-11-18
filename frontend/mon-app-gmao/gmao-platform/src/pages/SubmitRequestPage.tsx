import React, { useState, useEffect } from 'react';
import { 
  Box, 
  Button, 
  Grid, 
  Paper, 
  TextField, 
  Typography, 
  Autocomplete,
  MenuItem
} from '@mui/material';
import { gmaoApi } from '../api/gmaoApi';
import { useLanguage } from '../contexts/LanguageContext';
import { debounce } from '../utils/formatters';

interface Equipment {
  id: string;
  name: string;
  reference?: string;
  alerts?: string[];
}

const SubmitRequestPage: React.FC = () => {
  const [equipmentReference, setEquipmentReference] = useState('');
  const [equipmentName, setEquipmentName] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [description, setDescription] = useState('');
  const [senderName, setSenderName] = useState('');
  const [senderContact, setSenderContact] = useState('');
  const [senderDepartment, setSenderDepartment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<Equipment[]>([]);
  const [selectedEquipment, setSelectedEquipment] = useState<Equipment | null>(null);
  const [possibleAnomalies, setPossibleAnomalies] = useState<string[]>([]);
  const { t } = useLanguage();

  // Debounced search function
  const searchEquipment = debounce(async (searchTerm: string) => {
    if (searchTerm.length < 2) {
      setSearchResults([]);
      return;
    }
    try {
      const results = await gmaoApi.getEquipment(searchTerm);
      setSearchResults(results.map(r => ({
        id: r.id,
        name: r.name,
        reference: r.serialNumber,
        alerts: r.alerts
      })));
    } catch (error) {
      console.error('Error searching equipment:', error);
      setSearchResults([]);
    }
  }, 300);

  // Handle equipment selection
  const handleEquipmentSelect = (_event: any, value: Equipment | null) => {
    setSelectedEquipment(value);
    if (value) {
      setEquipmentName(value.name);
      setEquipmentReference(value.reference || '');
      setPossibleAnomalies(value.alerts || []);
    } else {
      setEquipmentName('');
      setEquipmentReference('');
      setPossibleAnomalies([]);
    }
  };

  const canSubmit = equipmentName.trim().length > 1 && symptoms.trim().length > 1;

  // Equipment loading handling
  useEffect(() => {
    if (equipmentName.length >= 2) {
      searchEquipment(equipmentName);
    }
  }, [equipmentName]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    
    // Validate that equipment exists
    if (!selectedEquipment && equipmentName.trim()) {
      try {
        // Try to find the equipment by exact name
        const searchResults = await gmaoApi.getEquipment(equipmentName.trim());
        const exactMatch = searchResults.find(eq =>
          eq.name.toLowerCase() === equipmentName.trim().toLowerCase() ||
          eq.serialNumber?.toLowerCase() === equipmentName.trim().toLowerCase()
        );
        
        if (!exactMatch) {
          setMessage(t('requests.equipmentNotFound') || 'Equipment not found. Please select from search results or verify the equipment name.');
          return;
        }
      } catch (error) {
        console.error('Error validating equipment:', error);
      }
    }
    
    try {
      setSubmitting(true);
      setMessage('');
      
      await gmaoApi.submitRequest({
        equipment_reference: equipmentReference || selectedEquipment?.reference || undefined,
        equipment_name: selectedEquipment?.name || equipmentName,
        symptoms,
        description: description || undefined,
        sender_name: senderName || undefined,
        sender_contact: senderContact || undefined,
        sender_department: senderDepartment || undefined,
      });
      
      setMessage(t('requests.submitted'));
      setEquipmentReference(''); setEquipmentName(''); setSymptoms(''); setDescription('');
      setSenderName(''); setSenderContact(''); setSenderDepartment('');
      // Reset equipment-related state
      setSelectedEquipment(null);
      setPossibleAnomalies([]);
    } catch (err: any) {
      let errorMessage = err?.message || t('requests.submitFailed');
      
      // Handle equipment not found error with more details
      if (err?.message?.includes('Equipment not found')) {
        errorMessage = t('requests.equipmentNotFound') || 'Equipment not found. Please select from available equipment or check the name/reference.';
      }
      
      setMessage(errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box p={3}>
      <Typography variant="h4" sx={{ fontWeight: 600, mb: 2 }}>{t('requests.submitTitle')}</Typography>
      <Paper sx={{ p: 3 }}>
        <Box component="form" onSubmit={handleSubmit}>
          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <TextField
                label={t('requests.equipmentReference')}
                fullWidth
                value={equipmentReference}
                onChange={(e)=>setEquipmentReference(e.target.value)}
                helperText={t('requests.optionalReference')}
                FormHelperTextProps={{ sx: { fontSize: '0.75rem' } }}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <Autocomplete
                options={searchResults}
                getOptionLabel={(option) => option.name}
                value={selectedEquipment}
                onChange={handleEquipmentSelect}
                onInputChange={(_event, value) => {
                  setEquipmentName(value);
                  searchEquipment(value);
                }}
                isOptionEqualToValue={(option, value) => option.id === value.id}
                filterOptions={(options, { inputValue }) => {
                  return options.filter(option =>
                    option.name.toLowerCase().includes(inputValue.toLowerCase())
                  );
                }}
                autoComplete
                includeInputInList
                filterSelectedOptions
                noOptionsText={t('requests.noEquipmentFound')}
                loadingText={t('requests.searching')}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label={t('requests.equipmentName')}
                    fullWidth
                    required
                    placeholder={t('requests.startTypingToSearch')}
                    helperText={
                      selectedEquipment ?
                        `${t('requests.selected')}: ${selectedEquipment.name}${selectedEquipment.reference ? ` (${selectedEquipment.reference})` : ''}` :
                        equipmentName.length >= 2 && searchResults.length === 0 ?
                          t('requests.noEquipmentFoundTryExact') :
                          t('requests.startTypingToSearch')
                    }
                    FormHelperTextProps={{
                      sx: {
                        color: selectedEquipment ? 'success.main' : 'text.secondary',
                        fontSize: '0.875rem'
                      }
                    }}
                  />
                )}
                renderOption={(props, option) => (
                  <li {...props}>
                    <Box sx={{ py: 1 }}>
                      <Typography variant="body1" sx={{ fontWeight: 500 }}>
                        {option.name}
                      </Typography>
                      {option.reference && (
                        <Typography variant="body2" color="text.secondary">
                          {t('requests.reference')}: {option.reference}
                        </Typography>
                      )}
                      {option.alerts && option.alerts.length > 0 && (
                        <Typography variant="caption" color="warning.main" sx={{ display: 'block', mt: 0.5 }}>
                          {option.alerts.length} {t('requests.alert', { count: option.alerts.length })}
                        </Typography>
                      )}
                    </Box>
                  </li>
                )}
              />
            </Grid>
            <Grid item xs={12}>
              <Autocomplete
                freeSolo
                options={possibleAnomalies}
                value={symptoms}
                onChange={(_event, newValue) => {
                  setSymptoms(newValue || '');
                }}
                onInputChange={(_event, newValue) => {
                  setSymptoms(newValue);
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label={t('requests.symptoms')}
                    fullWidth
                    required
                    placeholder={possibleAnomalies.length > 0 ? t('requests.selectOrEnterSymptom') : t('requests.describeSymptom')}
                    helperText={possibleAnomalies.length > 0 ? t('requests.suggestedSymptoms', { count: possibleAnomalies.length }) : ''}
                    FormHelperTextProps={{
                      sx: { color: 'info.main', fontSize: '0.875rem' }
                    }}
                  />
                )}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                label={t('requests.description')}
                fullWidth
                multiline
                minRows={3}
                value={description}
                onChange={(e)=>setDescription(e.target.value)}
                helperText={t('requests.optionalDescription')}
                FormHelperTextProps={{ sx: { fontSize: '0.75rem' } }}
              />
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField
                label={t('requests.yourName')}
                fullWidth
                value={senderName}
                onChange={(e)=>setSenderName(e.target.value)}
                helperText={t('requests.optionalName')}
                FormHelperTextProps={{ sx: { fontSize: '0.75rem' } }}
              />
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField
                label={t('requests.contact')}
                fullWidth
                value={senderContact}
                onChange={(e)=>setSenderContact(e.target.value)}
                helperText={t('requests.optionalContact')}
                FormHelperTextProps={{ sx: { fontSize: '0.75rem' } }}
              />
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField
                label={t('requests.department')}
                fullWidth
                value={senderDepartment}
                onChange={(e)=>setSenderDepartment(e.target.value)}
                helperText={t('requests.optionalDepartment')}
                FormHelperTextProps={{ sx: { fontSize: '0.75rem' } }}
              />
            </Grid>
            <Grid item xs={12}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Button
                  type="submit"
                  variant="contained"
                  disabled={!canSubmit || submitting}
                  size="large"
                >
                  {submitting ? t('requests.submitting') : t('requests.submit')}
                </Button>
                <Button
                  variant="outlined"
                  onClick={() => {
                    setEquipmentReference('');
                    setEquipmentName('');
                    setSymptoms('');
                    setDescription('');
                    setSenderName('');
                    setSenderContact('');
                    setSenderDepartment('');
                    setSelectedEquipment(null);
                    setPossibleAnomalies([]);
                    setMessage(null);
                  }}
                  color="secondary"
                >
                  {t('requests.clearForm')}
                </Button>
                {message && (
                  <Typography
                    sx={{
                      ml: 2,
                      color: message.includes(t('requests.submitted')) ? 'success.main' : 'error.main',
                      fontWeight: 500
                    }}
                  >
                    {message}
                  </Typography>
                )}
              </Box>
            </Grid>
          </Grid>
        </Box>
      </Paper>
    </Box>
  );
};

export default SubmitRequestPage;


