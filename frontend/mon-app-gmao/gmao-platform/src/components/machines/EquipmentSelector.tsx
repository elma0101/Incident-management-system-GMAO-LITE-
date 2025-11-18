import React, { useState, useEffect, useMemo } from 'react';
import {
  Autocomplete,
  TextField,
  Box,
  Typography,
  Chip,
  CircularProgress,
  Alert,
  Stack,
  Avatar,
  Tooltip
} from '@mui/material';
import {
  Build,
  LocationOn,
  CheckCircle,
  Warning,
  Error as ErrorIcon,
  Refresh
} from '@mui/icons-material';
import { MachineProps, EquipmentOption } from '../../types';
import { useEquipment } from '../../hooks/useGmaoApi';

interface EquipmentSelectorProps {
  value: string;
  onChange: (equipment: MachineProps | null) => void;
  disabled?: boolean;
  required?: boolean;
  error?: string;
  label?: string;
  placeholder?: string;
  fullWidth?: boolean;
  // Enhanced props for external data loading
  equipmentData?: MachineProps[];
  loading?: boolean;
  apiError?: string | null;
  onRefetch?: () => void;
  onSearchChange?: (searchTerm: string) => void;
  searchTerm?: string;
  isFromCache?: boolean;
  lastUpdated?: Date | null;
}

const EquipmentSelector: React.FC<EquipmentSelectorProps> = ({
  value,
  onChange,
  disabled = false,
  required = false,
  error,
  label = 'Equipment',
  placeholder = 'Search by name, code, or location...',
  fullWidth = true,
  // Enhanced props for external data loading
  equipmentData,
  loading: externalLoading,
  apiError: externalApiError,
  onRefetch,
  onSearchChange,
  searchTerm: externalSearchTerm,
  isFromCache,
  lastUpdated
}) => {
  // Use external data if provided, otherwise use internal hook
  const { data: internalMachines, loading: internalLoading, error: internalApiError, refetch: internalRefetch } = useEquipment();
  
  // Determine which data source to use
  const machines = equipmentData || internalMachines;
  const loading = externalLoading !== undefined ? externalLoading : internalLoading;
  const apiError = externalApiError !== undefined ? externalApiError : internalApiError;
  const refetch = onRefetch || internalRefetch;
  
  const [internalSearchTerm, setInternalSearchTerm] = useState('');
  const [selectedEquipment, setSelectedEquipment] = useState<MachineProps | null>(null);
  
  // Use external search term if provided, otherwise use internal
  const searchTerm = externalSearchTerm !== undefined ? externalSearchTerm : internalSearchTerm;
  const setSearchTerm = onSearchChange || setInternalSearchTerm;

  // Transform machines to equipment options for better search and display
  const equipmentOptions: EquipmentOption[] = useMemo(() => {
    if (!machines) return [];
    
    return machines.map(machine => ({
      id: machine.id,
      name: machine.name,
      code: machine.code,
      location: machine.location,
      status: machine.status,
      type: machine.type,
      isAvailable: machine.status === 'operational' || machine.status === 'active',
      manufacturer: machine.manufacturer,
      model: machine.model,
      lastMaintenance: machine.lastMaintenance,
      nextMaintenance: machine.nextMaintenance
    }));
  }, [machines]);

  // Find selected equipment based on value
  useEffect(() => {
    if (value && machines) {
      const found = machines.find(machine => 
        machine.id === value || 
        machine.name === value || 
        machine.code === value
      );
      setSelectedEquipment(found || null);
    } else {
      setSelectedEquipment(null);
    }
  }, [value, machines]);

  // Filter options based on search term
  const filteredOptions = useMemo(() => {
    if (!searchTerm.trim()) return equipmentOptions;
    
    const term = searchTerm.toLowerCase();
    return equipmentOptions.filter(option =>
      option.name.toLowerCase().includes(term) ||
      option.code.toLowerCase().includes(term) ||
      option.location.toLowerCase().includes(term) ||
      option.type.toLowerCase().includes(term) ||
      (option.manufacturer && option.manufacturer.toLowerCase().includes(term))
    );
  }, [equipmentOptions, searchTerm]);

  // Get status color and icon
  const getStatusInfo = (status: string) => {
    if (status === 'operational' || status === 'active') {
      return { color: 'success', icon: <CheckCircle fontSize="small" /> };
    } else if (status === 'maintenance' || status === 'under_maintenance') {
      return { color: 'warning', icon: <Warning fontSize="small" /> };
    } else if (status === 'broken' || status === 'out_of_order') {
      return { color: 'error', icon: <ErrorIcon fontSize="small" /> };
    } else {
      return { color: 'default', icon: <Build fontSize="small" /> };
    }
  };

  // Handle selection change
  const handleSelectionChange = (_event: any, newValue: EquipmentOption | null) => {
    if (newValue) {
      const machine = machines?.find(m => m.id === newValue.id);
      onChange(machine || null);
    } else {
      onChange(null);
    }
  };

  // Handle input change for search
  const handleInputChange = (_event: any, newInputValue: string) => {
    setSearchTerm(newInputValue);
  };

  // Render option in dropdown
  const renderOption = (props: any, option: EquipmentOption) => {
    const statusInfo = getStatusInfo(option.status);
    
    return (
      <Box component="li" {...props} key={option.id}>
        <Stack direction="row" spacing={2} alignItems="center" sx={{ width: '100%' }}>
          <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main' }}>
            <Build fontSize="small" />
          </Avatar>
          
          <Box sx={{ flex: 1, minWidth: 0, maxWidth: 350 }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
              <Tooltip title={option.name || 'Unnamed Equipment'} arrow>
                <Typography variant="body2" fontWeight="medium" sx={{ 
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  maxWidth: 250,
                  cursor: 'pointer'
                }}>
                  {option.name || 'Unnamed Equipment'}
                </Typography>
              </Tooltip>
              <Chip
                label={option.code || 'No Code'}
                size="small"
                variant="outlined"
                sx={{ fontSize: '0.75rem', flexShrink: 0 }}
              />
            </Stack>
            
            <Stack direction="row" spacing={1} alignItems="center">
              <LocationOn fontSize="small" color="action" />
              <Typography variant="caption" color="text.secondary" sx={{
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                maxWidth: 150
              }}>
                {option.location}
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0 }}>
                • {option.type}
              </Typography>
            </Stack>
          </Box>
          
          <Stack alignItems="flex-end" spacing={0.5}>
            <Chip
              icon={statusInfo.icon}
              label={option.status}
              size="small"
              color={statusInfo.color as any}
              variant={option.isAvailable ? 'filled' : 'outlined'}
            />
            {option.manufacturer && (
              <Typography variant="caption" color="text.secondary">
                {option.manufacturer}
              </Typography>
            )}
          </Stack>
        </Stack>
      </Box>
    );
  };

  // Render selected value with enhanced loading indicators
  const renderInput = (params: any) => {
    let helperText = error;
    
    // Add cache information to helper text
    if (!error && isFromCache && lastUpdated) {
      helperText = `Using cached data from ${lastUpdated.toLocaleString()}`;
    } else if (!error && !loading && machines && machines.length > 0) {
      helperText = `${machines.length} equipment items available`;
    }
    
    return (
      <TextField
        {...params}
        label={required ? `${label} *` : label}
        placeholder={placeholder}
        error={!!error}
        helperText={helperText}
        fullWidth={fullWidth}
        InputProps={{
          ...params.InputProps,
          startAdornment: selectedEquipment && (
            <Box sx={{ display: 'flex', alignItems: 'center', mr: 1 }}>
              <Build fontSize="small" color="action" />
            </Box>
          ),
          endAdornment: (
            <Stack direction="row" alignItems="center" spacing={0.5}>
              {loading && <CircularProgress color="inherit" size={20} />}
              {isFromCache && !loading && (
                <Tooltip title="Data loaded from cache" arrow>
                  <Chip
                    label="Cached"
                    size="small"
                    variant="outlined"
                    color="info"
                    sx={{ fontSize: '0.7rem', height: 20 }}
                  />
                </Tooltip>
              )}
              {params.InputProps.endAdornment}
            </Stack>
          ),
        }}
      />
    );
  };

  // Show error state with enhanced information
  if (apiError && !loading) {
    return (
      <Stack spacing={1}>
        <Alert 
          severity={isFromCache ? "warning" : "error"}
          action={
            <Chip
              icon={<Refresh />}
              label="Retry"
              onClick={refetch}
              size="small"
              variant="outlined"
            />
          }
        >
          {isFromCache 
            ? `Using cached data due to connection issue: ${apiError}`
            : `Failed to load equipment: ${apiError}`
          }
        </Alert>
        {isFromCache && lastUpdated && (
          <Typography variant="caption" color="text.secondary">
            Cached data from {lastUpdated.toLocaleString()}
          </Typography>
        )}
      </Stack>
    );
  }

  return (
    <Autocomplete
      value={selectedEquipment ? equipmentOptions.find(opt => opt.id === selectedEquipment.id) || null : null}
      onChange={handleSelectionChange}
      onInputChange={handleInputChange}
      options={filteredOptions}
      getOptionLabel={(option) => `${option.name || 'Unnamed Equipment'} (${option.code || 'No Code'})`}
      isOptionEqualToValue={(option, value) => option.id === value.id}
      loading={loading}
      disabled={disabled}
      filterOptions={(options) => options} // We handle filtering manually
      renderOption={renderOption}
      renderInput={renderInput}
      noOptionsText={
        searchTerm.trim() 
          ? `No equipment found matching "${searchTerm}"`
          : loading 
            ? "Loading equipment..." 
            : "No equipment available"
      }
      loadingText="Loading equipment..."
      sx={{
        '& .MuiAutocomplete-listbox': {
          maxHeight: 300,
          minWidth: 500, // Make dropdown wider to show full equipment names
        },
        '& .MuiAutocomplete-option': {
          padding: 1,
          minWidth: 500, // Ensure each option is wide enough
        },
        '& .MuiAutocomplete-popper': {
          minWidth: 500, // Make the entire dropdown popper wider
        }
      }}
    />
  );
};

export default EquipmentSelector;