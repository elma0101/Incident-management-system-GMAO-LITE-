import React, { useMemo, useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Typography, Chip, CircularProgress, Alert, Button, Stack, List, ListItemButton, ListItemText, Collapse, Tooltip, Menu, MenuItem, Divider, Checkbox, FormControlLabel, TextField, Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions, IconButton, FormControl, InputLabel, Select, OutlinedInput, ListSubheader } from '@mui/material';
import { gmaoApi } from '../api/gmaoApi';
import { ExpandMore, ChevronRight, Edit, Delete, Visibility, Clear, Search } from '@mui/icons-material';
import DataTable from '../components/common/DataTable';
import { useEquipment, useLocationsTree } from '../hooks/useGmaoApi';
import { LocationNode, Priority, QRCodeData, MachineProps, EquipmentSearchFilters, EquipmentStatus, EquipmentCriticality } from '../types';
import { formatDate } from '../utils/formatters';
import { useLanguage } from '../contexts/LanguageContext';
import QRCodeButton from '../components/machines/QRCodeButton';
import QRCodeModal from '../components/machines/QRCodeModal';
import EquipmentModal from '../components/machines/EquipmentModal';

const MachinesPage: React.FC = () => {
  const { data: locationsTree } = useLocationsTree();
  const [selectedLocation, setSelectedLocation] = useState<string>('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const { t } = useLanguage();
  const navigate = useNavigate();
  
  // Enhanced search and filtering state
  const [machines, setMachines] = useState<MachineProps[]>([]);
  const [machinesLoading, setMachinesLoading] = useState(false);
  const [machinesError, setMachinesError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchFilters, setSearchFilters] = useState<EquipmentSearchFilters>({
    searchTerm: '',
    location: '',
    status: [],
    type: [],
    manufacturer: [],
    criticality: [],
    maintenanceStatus: [],
    warrantyStatus: [],
    hasAlerts: undefined,
    sortBy: 'name',
    sortOrder: 'asc'
  });
  
  // QR Code modal state
  const [qrCodeModalOpen, setQrCodeModalOpen] = useState(false);
  const [selectedQRCodeData, setSelectedQRCodeData] = useState<QRCodeData | null>(null);
  const [selectedMachineInfo, setSelectedMachineInfo] = useState<{
    id: string;
    code: string;
    name: string;
    location?: string;
    type?: string;
    status?: string;
  } | null>(null);

  // Equipment modal state
  const [equipmentModalOpen, setEquipmentModalOpen] = useState(false);
  const [equipmentModalMode, setEquipmentModalMode] = useState<'create' | 'edit' | 'view'>('create');
  const [selectedEquipment, setSelectedEquipment] = useState<MachineProps | null>(null);
  const [equipmentModalLoading, setEquipmentModalLoading] = useState(false);

  // Delete confirmation dialog state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [equipmentToDelete, setEquipmentToDelete] = useState<MachineProps | null>(null);
  
  const [codeToPathText, setCodeToPathText] = useState<Record<string, string>>({});
  const [filtersAnchor, setFiltersAnchor] = useState<null | HTMLElement>(null);
  
  // Legacy filter state for backward compatibility
  const [filters, setFilters] = useState({
    status: new Set<string>(),
    manufacturer: new Set<string>(),
    priority: new Set<string>(),
    installFrom: '',
    installTo: ''
  });



  // Load equipment data with enhanced search
  const loadEquipment = useCallback(async (filters?: EquipmentSearchFilters) => {
    setMachinesLoading(true);
    setMachinesError(null);
    try {
      const searchParams = filters || searchFilters;
      const equipmentData = await gmaoApi.searchEquipment(searchParams);
      setMachines(equipmentData);
    } catch (error) {
      setMachinesError(error instanceof Error ? error.message : 'Failed to load equipment');
    } finally {
      setMachinesLoading(false);
    }
  }, [searchFilters]);

  // Initial load and location path setup
  React.useEffect(() => {
    (async () => {
      try {
        const list = await gmaoApi.getLocationsFlat();
        const nameMap: Record<string, string> = {};
        list.forEach(l => { nameMap[l.code] = l.nom; });
        const pathMap: Record<string, string> = {};
        list.forEach(l => {
          const parts = (l.path || '')
            .split('/')
            .filter(Boolean)
            .map(c => nameMap[c] || c);
          if (parts.length) pathMap[l.code] = parts.join(' > ');
        });
        setCodeToPathText(pathMap);
      } catch {
        // ignore
      }
    })();
    
    // Load initial equipment data
    loadEquipment();
  }, [loadEquipment]);

  // Update search when filters change
  React.useEffect(() => {
    const timeoutId = setTimeout(() => {
      loadEquipment();
    }, 300); // Debounce search
    
    return () => clearTimeout(timeoutId);
  }, [searchFilters, loadEquipment]);

  // Handle search term changes
  const handleSearchChange = useCallback((value: string) => {
    setSearchTerm(value);
    setSearchFilters(prev => ({
      ...prev,
      searchTerm: value
    }));
  }, []);

  // Handle location filter changes
  const handleLocationChange = useCallback((location: string) => {
    setSelectedLocation(location);
    setSearchFilters(prev => ({
      ...prev,
      location: location
    }));
  }, []);

  // Refresh equipment data
  const refetch = useCallback(() => {
    loadEquipment();
  }, [loadEquipment]);

  const flatLocations = useMemo(() => {
    const out: { code: string; name: string }[] = [];
    const walk = (node: LocationNode) => {
      out.push({ code: node.code, name: node.nom });
      node.children?.forEach(child => walk(child));
    };
    locationsTree?.forEach(n => walk(n));
    return out;
  }, [locationsTree]);

  const findLocationNameByCode = (code: string) => flatLocations.find(l => l.code === code)?.name || '';

  // QR Code handlers
  const handleQRCodeGenerated = (qrCodeData: QRCodeData, machineInfo: any) => {
    setSelectedQRCodeData(qrCodeData);
    setSelectedMachineInfo({
      id: machineInfo.id,
      code: machineInfo.code || machineInfo.id,
      name: machineInfo.name,
      location: findLocationNameByCode(machineInfo.location) || machineInfo.location,
      type: machineInfo.type,
      status: machineInfo.status
    });
    setQrCodeModalOpen(true);
  };

  const handleQRCodeModalClose = () => {
    setQrCodeModalOpen(false);
    setSelectedQRCodeData(null);
    setSelectedMachineInfo(null);
  };

  const machineColumns = [
    { id: 'sections', label: t('machines.sections') },
    { id: 'title', label: t('machines.title') },
    { id: 'description', label: t('machines.description') },
    { id: 'code', label: t('machines.code') },
    { id: 'costCenter', label: t('machines.costCenter') },
    { id: 'classificationType', label: t('machines.classificationType') },
    { id: 'manufacturer', label: t('machines.manufacturer') },
    { id: 'installationDate', label: t('machines.installationDate') },
    { id: 'priority', label: t('machines.priority'), format: (value: string) => {
      const color = value === 'urgent' ? 'error' : value === 'high' ? 'warning' : 'default';
      const translatedValue = value === 'urgent' ? t('priority.urgent') : value === 'high' ? t('priority.high') : t('priority.standard');
      return <Chip label={translatedValue} color={color as any} size="small" />;
    } },
    { id: 'location', label: t('machines.location') },
    { id: 'status', label: t('machines.status'), format: (value: string) => {
      const translatedValue = value === 'operational' ? t('status.operational') : value === 'maintenance' ? t('status.maintenance') : t('status.outOfService');
      return <Chip label={translatedValue} color={value === 'operational' ? 'success' : 'warning'} size="small" />;
    } },
    { id: 'qrCode', label: t('machines.qrCode') || 'QR Code', align: 'center' as const },
    { id: 'actions', label: t('common.actions') || 'Actions', align: 'center' as const }
  ];

  // Available filter values from current equipment data
  const availableStatuses = useMemo(() => 
    Object.values(EquipmentStatus), []);
  const availableManufacturers = useMemo(() => 
    Array.from(new Set((machines || []).map(m => m.manufacturer).filter(Boolean))), [machines]);
  const availablePriorities = useMemo(() => 
    Object.values(Priority), []);
  const availableTypes = useMemo(() => 
    Array.from(new Set((machines || []).map(m => m.type).filter(Boolean))), [machines]);
  const availableCriticalities = useMemo(() => 
    Object.values(EquipmentCriticality), []);
  const availableMaintenanceStatuses = useMemo(() => 
    ['due', 'overdue', 'completed', 'scheduled'] as const, []);
  const availableWarrantyStatuses = useMemo(() => 
    ['active', 'expiring', 'expired'] as const, []);

  // Clear all filters
  const clearAllFilters = useCallback(() => {
    setSearchTerm('');
    setSelectedLocation('');
    setSearchFilters({
      searchTerm: '',
      location: '',
      status: [],
      type: [],
      manufacturer: [],
      criticality: [],
      maintenanceStatus: [],
      warrantyStatus: [],
      hasAlerts: undefined,
      sortBy: 'name',
      sortOrder: 'asc'
    });
    setFilters({
      status: new Set(),
      manufacturer: new Set(),
      priority: new Set(),
      installFrom: '',
      installTo: ''
    });
  }, []);

  const handleMachineClick = (machineId: string) => {
    navigate(`/machines/${machineId}`);
  };

  // Equipment CRUD handlers
  const handleCreateEquipment = () => {
    setSelectedEquipment(null);
    setEquipmentModalMode('create');
    setEquipmentModalOpen(true);
  };

  const handleEditEquipment = (equipment: MachineProps) => {
    setSelectedEquipment(equipment);
    setEquipmentModalMode('edit');
    setEquipmentModalOpen(true);
  };

  const handleViewEquipment = (equipment: MachineProps) => {
    setSelectedEquipment(equipment);
    setEquipmentModalMode('view');
    setEquipmentModalOpen(true);
  };

  const handleDeleteEquipment = (equipment: MachineProps) => {
    setEquipmentToDelete(equipment);
    setDeleteDialogOpen(true);
  };

  const handleEquipmentModalClose = () => {
    setEquipmentModalOpen(false);
    setSelectedEquipment(null);
    setEquipmentModalLoading(false);
  };

  const handleEquipmentSave = async (equipmentData: Partial<MachineProps>) => {
    setEquipmentModalLoading(true);
    try {
      if (equipmentModalMode === 'create') {
        await gmaoApi.createEquipment(equipmentData);
      } else if (equipmentModalMode === 'edit' && selectedEquipment) {
        await gmaoApi.updateEquipment(selectedEquipment.id, equipmentData);
      }
      
      // Refresh the equipment list
      refetch();
      handleEquipmentModalClose();
    } catch (error) {
      console.error('Error saving equipment:', error);
      // Error handling is done in the modal
      throw error;
    } finally {
      setEquipmentModalLoading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!equipmentToDelete) return;
    
    try {
      await gmaoApi.deleteEquipment(equipmentToDelete.id);
      refetch();
      setDeleteDialogOpen(false);
      setEquipmentToDelete(null);
    } catch (error) {
      console.error('Error deleting equipment:', error);
      // Could add a toast notification here
    }
  };

  const handleCancelDelete = () => {
    setDeleteDialogOpen(false);
    setEquipmentToDelete(null);
  };

  const machineRows = (machines || []).map(machine => ({
    id: machine.id,
    sections: '2',
    title: machine.name,
    description: `${machine.type}`,
    code: machine.code || machine.id,
    costCenter: '',
    classificationType: machine.type,
    manufacturer: machine.manufacturer || '-',
    installationDate: machine.installationDate ? formatDate(new Date(machine.installationDate)) : '-',
    priority: (machine.priority || 'standard') as Priority,
    location: (
      <Tooltip
        arrow
        title={codeToPathText[machine.location] || findLocationNameByCode(machine.location) || machine.location}
        slotProps={{ tooltip: { sx: { bgcolor: 'common.black', color: 'common.white' } }, arrow: { sx: { color: 'common.black' } } }}
      >
        <Box component="span">{findLocationNameByCode(machine.location) || machine.location}</Box>
      </Tooltip>
    ),
    status: machine.status,
    qrCode: (
      <QRCodeButton
        machineId={machine.id}
        machineCode={machine.code || machine.id}
        machineName={machine.name}
        onQRCodeGenerated={(qrCodeData) => handleQRCodeGenerated(qrCodeData, machine)}
      />
    ),
    actions: (
      <Stack direction="row" spacing={0.5}>
        <Tooltip title={t('common.view') || 'View'}>
          <IconButton
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              handleViewEquipment(machine);
            }}
          >
            <Visibility fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title={t('common.edit') || 'Edit'}>
          <IconButton
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              handleEditEquipment(machine);
            }}
          >
            <Edit fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title={t('common.delete') || 'Delete'}>
          <IconButton
            size="small"
            color="error"
            onClick={(e) => {
              e.stopPropagation();
              handleDeleteEquipment(machine);
            }}
          >
            <Delete fontSize="small" />
          </IconButton>
        </Tooltip>
      </Stack>
    ),
    // Store the original machine data for actions
    _machine: machine
  }));

  const handleMachineCreate = () => {
    handleCreateEquipment();
  };

  const handleMachineExport = async () => {
    try {
      const blob = await gmaoApi.exportEquipmentToCsv();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `equipment_export_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Error exporting machines:', error);
      // Using Alert component properly as JSX
      return (
        <Alert severity="error">
          {t('machines.exportError') || 'Failed to export machines'}
        </Alert>
      );
    }
  };

  if (machinesError) {
    return (
      <Box>
        <Typography variant="h4" sx={{ fontWeight: 600, mb: 3 }}>
          Machines
        </Typography>
        <Alert severity="error" sx={{ mb: 2 }}>
          {t('machines.errorLoading')} {machinesError}
        </Alert>
        <Button onClick={refetch} variant="outlined">
          {t('common.retry')}
        </Button>
      </Box>
    );
  }

  // Recursive tree renderer (List + Collapse to avoid extra deps)
  const LocationBranch: React.FC<{
    node: LocationNode;
    expanded: Record<string, boolean>;
    setExpanded: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
    selected: string;
    onSelect: (code: string) => void;
    depth?: number;
  }> = ({ node, expanded, setExpanded, selected, onSelect, depth = 0 }) => {
    const hasChildren = !!node.children && node.children.length > 0;
    const isOpen = !!expanded[node.code];
    const toggle = () => setExpanded(prev => ({ ...prev, [node.code]: !prev[node.code] }));

    return (
      <>
        <ListItemButton
          dense
          selected={selected === node.code}
          onClick={() => onSelect(node.code)}
          sx={{ pl: 1 + depth * 2 }}
        >
          {hasChildren ? (
            isOpen ? <ExpandMore onClick={(e) => { e.stopPropagation(); toggle(); }} /> : <ChevronRight onClick={(e) => { e.stopPropagation(); toggle(); }} />
          ) : (
            <Box sx={{ width: 24 }} />
          )}
          <ListItemText primary={node.nom} sx={{ ml: 1 }} />
        </ListItemButton>
        {hasChildren && (
          <Collapse in={isOpen} timeout="auto" unmountOnExit>
            <List dense disablePadding>
              {node.children!.map(child => (
                <LocationBranch
                  key={child.code}
                  node={child}
                  expanded={expanded}
                  setExpanded={setExpanded}
                  selected={selected}
                  onSelect={onSelect}
                  depth={depth + 1}
                />
              ))}
            </List>
          </Collapse>
        )}
      </>
    );
  };

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: '260px 1fr',
        gridTemplateRows: 'auto 1fr',
        gridTemplateAreas: '"spacer header" "aside table"',
        height: '100%',
        ml: -5,
        mr: -3
      }}
    >
      {/* Header row (right column only) */}
      <Box sx={{ gridArea: 'spacer' }} />
      <Box sx={{ gridArea: 'header', p: 3 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2}>
          <Typography variant="h4" sx={{ fontWeight: 600 }}>
            {t('machines.title')} ({machines?.length || 0})
          </Typography>
          
          {/* Enhanced Search Bar */}
          <Stack direction="row" spacing={2} alignItems="center">
            <TextField
              placeholder={t('machines.searchPlaceholder') || 'Search equipment...'}
              size="small"
              value={searchTerm}
              onChange={(e) => handleSearchChange(e.target.value)}
              InputProps={{
                startAdornment: <Search sx={{ mr: 1, color: 'text.secondary' }} />
              }}
              sx={{ minWidth: 300 }}
            />
            
            {/* Clear filters button */}
            {(searchTerm || selectedLocation || 
              searchFilters.status?.length || 
              searchFilters.manufacturer?.length || 
              searchFilters.type?.length ||
              searchFilters.criticality?.length ||
              searchFilters.maintenanceStatus?.length) && (
              <Button
                startIcon={<Clear />}
                variant="outlined"
                size="small"
                onClick={clearAllFilters}
              >
                {t('common.clearFilters') || 'Clear Filters'}
              </Button>
            )}
          </Stack>
        </Stack>
      </Box>

      {/* Left aside aligned with table top */}
      <Box
        sx={{
          gridArea: 'aside',
          mt: 3,
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 2,
          bgcolor: 'background.paper',
          p: 2
        }}
      >
        <Typography variant="subtitle2" sx={{ mb: 2 }}>{t('machines.filterByLocation')}</Typography>
        <Box sx={{ maxHeight: 400, overflow: 'auto' }}>
          <List dense disablePadding>
            <ListItemButton selected={selectedLocation === ''} onClick={() => handleLocationChange('')}>
              <ListItemText primary={t('machines.allLocations')} />
            </ListItemButton>
            {locationsTree?.map(root => (
              <LocationBranch
                key={root.code}
                node={root}
                expanded={expanded}
                setExpanded={setExpanded}
                selected={selectedLocation}
                onSelect={handleLocationChange}
              />
            ))}
          </List>
        </Box>
      </Box>

      {/* Table area */}
      <Box sx={{ gridArea: 'table', p: 3 }}>
        {machinesLoading ? (
          <Box display="flex" justifyContent="center" p={4}>
            <CircularProgress />
          </Box>
        ) : (
      <DataTable
        columns={machineColumns}
        rows={machineRows}
        onRowClick={(row) => handleMachineClick(row.id)}
        onCreateClick={handleMachineCreate}
        onExportClick={handleMachineExport}
        onFilterClick={(anchor) => setFiltersAnchor(anchor)}
        emptyMessage={t('machines.noMachines')}
        showDefaultActions={false}
        searchable={true}
        externalSearch={true}
        searchValue={searchTerm}
        onSearchChange={handleSearchChange}
      />
        )}
      </Box>

      {/* Enhanced Filters Menu */}
      <Menu
        anchorEl={filtersAnchor}
        open={Boolean(filtersAnchor)}
        onClose={() => setFiltersAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        PaperProps={{ sx: { maxWidth: 400, maxHeight: 600 } }}
      >
        {/* Equipment Status Filter */}
        <Box sx={{ px: 2, py: 1, minWidth: 320 }}>
          <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
            {t('filters.equipmentStatus') || 'Equipment Status'}
          </Typography>
          <Stack direction="row" flexWrap="wrap" gap={0.5}>
            {availableStatuses.map((status) => (
              <FormControlLabel
                key={status}
                control={
                  <Checkbox 
                    size="small" 
                    checked={searchFilters.status?.includes(status as EquipmentStatus) || false}
                    onChange={(e) => {
                      setSearchFilters(prev => ({
                        ...prev,
                        status: e.target.checked 
                          ? [...(prev.status || []), status as EquipmentStatus]
                          : (prev.status || []).filter(s => s !== status)
                      }));
                    }}
                  />
                }
                label={status}
                sx={{ fontSize: '0.875rem' }}
              />
            ))}
          </Stack>
        </Box>
        
        <Divider />
        
        {/* Equipment Type Filter */}
        <Box sx={{ px: 2, py: 1 }}>
          <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
            {t('filters.equipmentType') || 'Equipment Type'}
          </Typography>
          <Stack direction="column" maxHeight={120} sx={{ overflowY: 'auto' }}>
            {availableTypes.map((type) => (
              <FormControlLabel
                key={type}
                control={
                  <Checkbox 
                    size="small" 
                    checked={searchFilters.type?.includes(type) || false}
                    onChange={(e) => {
                      setSearchFilters(prev => ({
                        ...prev,
                        type: e.target.checked 
                          ? [...(prev.type || []), type]
                          : (prev.type || []).filter(t => t !== type)
                      }));
                    }}
                  />
                }
                label={type}
                sx={{ fontSize: '0.875rem' }}
              />
            ))}
          </Stack>
        </Box>
        
        <Divider />
        
        {/* Manufacturer Filter */}
        <Box sx={{ px: 2, py: 1 }}>
          <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
            {t('filters.manufacturer') || 'Manufacturer'}
          </Typography>
          <Stack direction="column" maxHeight={120} sx={{ overflowY: 'auto' }}>
            {availableManufacturers.map((manufacturer) => (
              <FormControlLabel
                key={manufacturer}
                control={
                  <Checkbox 
                    size="small" 
                    checked={searchFilters.manufacturer?.includes(manufacturer) || false}
                    onChange={(e) => {
                      setSearchFilters(prev => ({
                        ...prev,
                        manufacturer: e.target.checked 
                          ? [...(prev.manufacturer || []), manufacturer]
                          : (prev.manufacturer || []).filter(m => m !== manufacturer)
                      }));
                    }}
                  />
                }
                label={manufacturer}
                sx={{ fontSize: '0.875rem' }}
              />
            ))}
          </Stack>
        </Box>
        
        <Divider />
        
        {/* Criticality Filter */}
        <Box sx={{ px: 2, py: 1 }}>
          <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
            {t('filters.criticality') || 'Criticality'}
          </Typography>
          <Stack direction="row" flexWrap="wrap" gap={0.5}>
            {availableCriticalities.map((criticality) => (
              <FormControlLabel
                key={criticality}
                control={
                  <Checkbox 
                    size="small" 
                    checked={searchFilters.criticality?.includes(criticality as EquipmentCriticality) || false}
                    onChange={(e) => {
                      setSearchFilters(prev => ({
                        ...prev,
                        criticality: e.target.checked 
                          ? [...(prev.criticality || []), criticality as EquipmentCriticality]
                          : (prev.criticality || []).filter(c => c !== criticality)
                      }));
                    }}
                  />
                }
                label={criticality}
                sx={{ fontSize: '0.875rem' }}
              />
            ))}
          </Stack>
        </Box>
        
        <Divider />
        
        {/* Maintenance Status Filter */}
        <Box sx={{ px: 2, py: 1 }}>
          <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
            {t('filters.maintenanceStatus') || 'Maintenance Status'}
          </Typography>
          <Stack direction="row" flexWrap="wrap" gap={0.5}>
            {availableMaintenanceStatuses.map((status) => (
              <FormControlLabel
                key={status}
                control={
                  <Checkbox 
                    size="small" 
                    checked={searchFilters.maintenanceStatus?.includes(status) || false}
                    onChange={(e) => {
                      setSearchFilters(prev => ({
                        ...prev,
                        maintenanceStatus: e.target.checked 
                          ? [...(prev.maintenanceStatus || []), status]
                          : (prev.maintenanceStatus || []).filter(s => s !== status)
                      }));
                    }}
                  />
                }
                label={status}
                sx={{ fontSize: '0.875rem' }}
              />
            ))}
          </Stack>
        </Box>
        
        <Divider />
        
        {/* Warranty Status Filter */}
        <Box sx={{ px: 2, py: 1 }}>
          <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
            {t('filters.warrantyStatus') || 'Warranty Status'}
          </Typography>
          <Stack direction="row" flexWrap="wrap" gap={0.5}>
            {availableWarrantyStatuses.map((status) => (
              <FormControlLabel
                key={status}
                control={
                  <Checkbox 
                    size="small" 
                    checked={searchFilters.warrantyStatus?.includes(status) || false}
                    onChange={(e) => {
                      setSearchFilters(prev => ({
                        ...prev,
                        warrantyStatus: e.target.checked 
                          ? [...(prev.warrantyStatus || []), status]
                          : (prev.warrantyStatus || []).filter(s => s !== status)
                      }));
                    }}
                  />
                }
                label={status}
                sx={{ fontSize: '0.875rem' }}
              />
            ))}
          </Stack>
        </Box>
        
        <Divider />
        
        {/* Alerts Filter */}
        <Box sx={{ px: 2, py: 1 }}>
          <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
            {t('filters.alerts') || 'Alerts'}
          </Typography>
          <FormControlLabel
            control={
              <Checkbox 
                size="small" 
                checked={searchFilters.hasAlerts === true}
                indeterminate={searchFilters.hasAlerts === undefined}
                onChange={(e) => {
                  setSearchFilters(prev => ({
                    ...prev,
                    hasAlerts: e.target.checked ? true : undefined
                  }));
                }}
              />
            }
            label={t('filters.hasActiveAlerts') || 'Has Active Alerts'}
          />
        </Box>
        
        <Divider />
        
        {/* Sort Options */}
        <Box sx={{ px: 2, py: 1 }}>
          <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
            {t('filters.sortBy') || 'Sort By'}
          </Typography>
          <Stack direction="row" spacing={1}>
            <FormControl size="small" sx={{ minWidth: 120 }}>
              <Select
                value={searchFilters.sortBy || 'name'}
                onChange={(e) => setSearchFilters(prev => ({ ...prev, sortBy: e.target.value as any }))}
              >
                <MenuItem value="name">{t('common.name') || 'Name'}</MenuItem>
                <MenuItem value="code">{t('common.code') || 'Code'}</MenuItem>
                <MenuItem value="status">{t('common.status') || 'Status'}</MenuItem>
                <MenuItem value="lastMaintenance">{t('filters.lastMaintenance') || 'Last Maintenance'}</MenuItem>
                <MenuItem value="nextMaintenance">{t('filters.nextMaintenance') || 'Next Maintenance'}</MenuItem>
                <MenuItem value="criticality">{t('filters.criticality') || 'Criticality'}</MenuItem>
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 100 }}>
              <Select
                value={searchFilters.sortOrder || 'asc'}
                onChange={(e) => setSearchFilters(prev => ({ ...prev, sortOrder: e.target.value as 'asc' | 'desc' }))}
              >
                <MenuItem value="asc">{t('common.ascending') || 'A-Z'}</MenuItem>
                <MenuItem value="desc">{t('common.descending') || 'Z-A'}</MenuItem>
              </Select>
            </FormControl>
          </Stack>
        </Box>
        
        <Divider />
        
        {/* Clear All Filters */}
        <MenuItem onClick={clearAllFilters}>
          <Clear sx={{ mr: 1 }} />
          {t('common.clearAllFilters') || 'Clear All Filters'}
        </MenuItem>
      </Menu>

      {/* QR Code Modal */}
      {selectedQRCodeData && selectedMachineInfo && (
        <QRCodeModal
          open={qrCodeModalOpen}
          onClose={handleQRCodeModalClose}
          qrCodeData={selectedQRCodeData}
          machineInfo={selectedMachineInfo}
        />
      )}

      {/* Equipment Modal */}
      <EquipmentModal
        open={equipmentModalOpen}
        onClose={handleEquipmentModalClose}
        equipment={selectedEquipment}
        mode={equipmentModalMode}
        onSave={handleEquipmentSave}
        loading={equipmentModalLoading}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialogOpen}
        onClose={handleCancelDelete}
        aria-labelledby="delete-dialog-title"
        aria-describedby="delete-dialog-description"
      >
        <DialogTitle id="delete-dialog-title">
          {t('common.confirmDelete') || 'Confirm Delete'}
        </DialogTitle>
        <DialogContent>
          <DialogContentText id="delete-dialog-description">
            {t('machines.deleteConfirmation') || 'Are you sure you want to delete this equipment?'} 
            {equipmentToDelete && (
              <>
                <br />
                <strong>{equipmentToDelete.name}</strong> ({equipmentToDelete.code || equipmentToDelete.id})
              </>
            )}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCancelDelete} color="primary">
            {t('common.cancel') || 'Cancel'}
          </Button>
          <Button onClick={handleConfirmDelete} color="error" variant="contained">
            {t('common.delete') || 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default MachinesPage;