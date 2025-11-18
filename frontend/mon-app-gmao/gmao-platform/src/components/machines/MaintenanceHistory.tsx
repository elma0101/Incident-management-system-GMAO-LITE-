import React, { useState, useMemo } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  TextField,
  InputAdornment,
  IconButton,
  Tooltip,
  Collapse,
  Grid,
  Divider,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material';
import {
  Search as SearchIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  Build as BuildIcon,
  Warning as WarningIcon,
  ReportProblem as EmergencyIcon,
  Schedule as ScheduleIcon,
  Person as PersonIcon,
  AccessTime as AccessTimeIcon,
  AttachMoney as AttachMoneyIcon,
  Inventory as InventoryIcon,
  Notes as NotesIcon,
  FilterList as FilterListIcon,
  GetApp as GetAppIcon
} from '@mui/icons-material';
import { format, parseISO, isValid } from 'date-fns';
import { MaintenanceRecord, MaterialUsage } from '../../types';

interface MaintenanceHistoryProps {
  equipmentId: string;
  maintenanceRecords: MaintenanceRecord[];
  loading?: boolean;
  onRefresh?: () => void;
}

interface MaintenanceFilters {
  searchTerm: string;
  type: string;
  technician: string;
  dateFrom: string;
  dateTo: string;
  status: string;
}

const MaintenanceHistory: React.FC<MaintenanceHistoryProps> = ({
  equipmentId,
  maintenanceRecords,
  loading = false,
  onRefresh
}) => {
  const [expandedRecord, setExpandedRecord] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<MaintenanceRecord | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  
  const [filters, setFilters] = useState<MaintenanceFilters>({
    searchTerm: '',
    type: '',
    technician: '',
    dateFrom: '',
    dateTo: '',
    status: ''
  });

  // Get unique values for filter dropdowns
  const uniqueTypes = useMemo(() => {
    const types = maintenanceRecords.map(record => record.type);
    return [...new Set(types)];
  }, [maintenanceRecords]);

  const uniqueTechnicians = useMemo(() => {
    const technicians = maintenanceRecords.map(record => record.technician);
    return [...new Set(technicians)];
  }, [maintenanceRecords]);

  const uniqueStatuses = useMemo(() => {
    const statuses = maintenanceRecords.map(record => record.status);
    return [...new Set(statuses)];
  }, [maintenanceRecords]);

  // Filter and sort maintenance records
  const filteredRecords = useMemo(() => {
    let filtered = maintenanceRecords.filter(record => {
      // Search term filter
      if (filters.searchTerm) {
        const searchLower = filters.searchTerm.toLowerCase();
        const matchesSearch = 
          record.description.toLowerCase().includes(searchLower) ||
          record.technician.toLowerCase().includes(searchLower) ||
          record.notes?.toLowerCase().includes(searchLower) ||
          record.partsUsed.some(part => 
            part.materialName.toLowerCase().includes(searchLower)
          );
        if (!matchesSearch) return false;
      }

      // Type filter
      if (filters.type && record.type !== filters.type) return false;

      // Technician filter
      if (filters.technician && record.technician !== filters.technician) return false;

      // Status filter
      if (filters.status && record.status !== filters.status) return false;

      // Date range filter
      if (filters.dateFrom) {
        const fromDate = new Date(filters.dateFrom);
        if (record.date < fromDate) return false;
      }
      if (filters.dateTo) {
        const toDate = new Date(filters.dateTo);
        toDate.setHours(23, 59, 59, 999); // End of day
        if (record.date > toDate) return false;
      }

      return true;
    });

    // Sort by date (most recent first)
    return filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [maintenanceRecords, filters]);

  const handleFilterChange = (field: keyof MaintenanceFilters, value: string) => {
    setFilters(prev => ({ ...prev, [field]: value }));
  };

  const clearFilters = () => {
    setFilters({
      searchTerm: '',
      type: '',
      technician: '',
      dateFrom: '',
      dateTo: '',
      status: ''
    });
  };

  const toggleExpanded = (recordId: string) => {
    setExpandedRecord(expandedRecord === recordId ? null : recordId);
  };

  const openDetailDialog = (record: MaintenanceRecord) => {
    setSelectedRecord(record);
    setDetailDialogOpen(true);
  };

  const closeDetailDialog = () => {
    setSelectedRecord(null);
    setDetailDialogOpen(false);
  };

  const getMaintenanceTypeIcon = (type: string) => {
    switch (type) {
      case 'preventive':
        return <ScheduleIcon color="primary" />;
      case 'corrective':
        return <BuildIcon color="warning" />;
      case 'emergency':
        return <EmergencyIcon color="error" />;
      default:
        return <BuildIcon />;
    }
  };

  const getMaintenanceTypeColor = (type: string): "default" | "primary" | "secondary" | "error" | "info" | "success" | "warning" => {
    switch (type) {
      case 'preventive':
        return 'primary';
      case 'corrective':
        return 'warning';
      case 'emergency':
        return 'error';
      default:
        return 'default';
    }
  };

  const getStatusColor = (status: string): "default" | "primary" | "secondary" | "error" | "info" | "success" | "warning" => {
    switch (status) {
      case 'completed':
        return 'success';
      case 'in_progress':
        return 'info';
      case 'scheduled':
        return 'primary';
      case 'cancelled':
        return 'error';
      default:
        return 'default';
    }
  };

  const formatDuration = (minutes: number): string => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR'
    }).format(amount);
  };

  const formatDate = (date: Date | string): string => {
    const dateObj = typeof date === 'string' ? parseISO(date) : date;
    if (!isValid(dateObj)) return 'Date invalide';
    return format(dateObj, 'dd/MM/yyyy HH:mm');
  };

  const calculateTotalCost = (record: MaintenanceRecord): number => {
    const laborCost = record.cost || 0;
    const materialsCost = record.partsUsed.reduce((sum, part) => {
      // Assuming we have cost per unit in the material data
      return sum + (part.quantity * 0); // Would need actual material cost
    }, 0);
    return laborCost + materialsCost;
  };

  return (
    <Card>
      <CardContent>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="h6" component="h2">
            Historique de maintenance
          </Typography>
          <Box display="flex" gap={1}>
            <Tooltip title="Filtres">
              <IconButton
                onClick={() => setShowFilters(!showFilters)}
                color={showFilters ? 'primary' : 'default'}
              >
                <FilterListIcon />
              </IconButton>
            </Tooltip>
            {onRefresh && (
              <Tooltip title="Actualiser">
                <IconButton onClick={onRefresh}>
                  <GetAppIcon />
                </IconButton>
              </Tooltip>
            )}
          </Box>
        </Box>

        {/* Filters Section */}
        <Collapse in={showFilters}>
          <Paper elevation={1} sx={{ p: 2, mb: 2 }}>
            <Grid container spacing={2}>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="Rechercher"
                  value={filters.searchTerm}
                  onChange={(e) => handleFilterChange('searchTerm', e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon />
                      </InputAdornment>
                    ),
                  }}
                  placeholder="Description, technicien, pièces..."
                />
              </Grid>
              <Grid item xs={12} md={2}>
                <FormControl fullWidth>
                  <InputLabel>Type</InputLabel>
                  <Select
                    value={filters.type}
                    onChange={(e) => handleFilterChange('type', e.target.value)}
                    label="Type"
                  >
                    <MenuItem value="">Tous</MenuItem>
                    {uniqueTypes.map(type => (
                      <MenuItem key={type} value={type}>
                        {type === 'preventive' ? 'Préventive' : 
                         type === 'corrective' ? 'Corrective' : 
                         type === 'emergency' ? 'Urgence' : type}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={2}>
                <FormControl fullWidth>
                  <InputLabel>Technicien</InputLabel>
                  <Select
                    value={filters.technician}
                    onChange={(e) => handleFilterChange('technician', e.target.value)}
                    label="Technicien"
                  >
                    <MenuItem value="">Tous</MenuItem>
                    {uniqueTechnicians.map(tech => (
                      <MenuItem key={tech} value={tech}>
                        {tech}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={2}>
                <FormControl fullWidth>
                  <InputLabel>Statut</InputLabel>
                  <Select
                    value={filters.status}
                    onChange={(e) => handleFilterChange('status', e.target.value)}
                    label="Statut"
                  >
                    <MenuItem value="">Tous</MenuItem>
                    {uniqueStatuses.map(status => (
                      <MenuItem key={status} value={status}>
                        {status === 'completed' ? 'Terminé' :
                         status === 'in_progress' ? 'En cours' :
                         status === 'scheduled' ? 'Planifié' :
                         status === 'cancelled' ? 'Annulé' : status}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={2}>
                <Button
                  fullWidth
                  variant="outlined"
                  onClick={clearFilters}
                  sx={{ height: '56px' }}
                >
                  Effacer
                </Button>
              </Grid>
            </Grid>
            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid item xs={12} md={3}>
                <TextField
                  fullWidth
                  type="date"
                  label="Date de début"
                  value={filters.dateFrom}
                  onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid item xs={12} md={3}>
                <TextField
                  fullWidth
                  type="date"
                  label="Date de fin"
                  value={filters.dateTo}
                  onChange={(e) => handleFilterChange('dateTo', e.target.value)}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
            </Grid>
          </Paper>
        </Collapse>

        {/* Results Summary */}
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {filteredRecords.length} intervention{filteredRecords.length !== 1 ? 's' : ''} trouvée{filteredRecords.length !== 1 ? 's' : ''}
          {filters.searchTerm || filters.type || filters.technician || filters.status || filters.dateFrom || filters.dateTo ? 
            ` (${maintenanceRecords.length} au total)` : ''}
        </Typography>

        {/* Maintenance Records Table */}
        {filteredRecords.length === 0 ? (
          <Box textAlign="center" py={4}>
            <Typography variant="body1" color="text.secondary">
              {maintenanceRecords.length === 0 
                ? "Aucun historique de maintenance disponible"
                : "Aucune intervention ne correspond aux critères de recherche"}
            </Typography>
          </Box>
        ) : (
          <TableContainer component={Paper} variant="outlined">
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell width="40px"></TableCell>
                  <TableCell>Date</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Description</TableCell>
                  <TableCell>Technicien</TableCell>
                  <TableCell>Durée</TableCell>
                  <TableCell>Statut</TableCell>
                  <TableCell>Coût</TableCell>
                  <TableCell width="40px"></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredRecords.map((record) => (
                  <React.Fragment key={record.id}>
                    <TableRow 
                      hover 
                      sx={{ cursor: 'pointer' }}
                      onClick={() => toggleExpanded(record.id)}
                    >
                      <TableCell>
                        {getMaintenanceTypeIcon(record.type)}
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {formatDate(record.date)}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={
                            record.type === 'preventive' ? 'Préventive' :
                            record.type === 'corrective' ? 'Corrective' :
                            record.type === 'emergency' ? 'Urgence' : record.type
                          }
                          color={getMaintenanceTypeColor(record.type)}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" noWrap>
                          {record.description}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Box display="flex" alignItems="center" gap={1}>
                          <PersonIcon fontSize="small" color="action" />
                          <Typography variant="body2">
                            {record.technician}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Box display="flex" alignItems="center" gap={1}>
                          <AccessTimeIcon fontSize="small" color="action" />
                          <Typography variant="body2">
                            {formatDuration(record.duration)}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={
                            record.status === 'completed' ? 'Terminé' :
                            record.status === 'in_progress' ? 'En cours' :
                            record.status === 'scheduled' ? 'Planifié' :
                            record.status === 'cancelled' ? 'Annulé' : record.status
                          }
                          color={getStatusColor(record.status)}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        {record.cost && (
                          <Box display="flex" alignItems="center" gap={1}>
                            <AttachMoneyIcon fontSize="small" color="action" />
                            <Typography variant="body2">
                              {formatCurrency(record.cost)}
                            </Typography>
                          </Box>
                        )}
                      </TableCell>
                      <TableCell>
                        <IconButton size="small">
                          {expandedRecord === record.id ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                        </IconButton>
                      </TableCell>
                    </TableRow>
                    
                    {/* Expanded Details Row */}
                    <TableRow>
                      <TableCell colSpan={9} sx={{ p: 0 }}>
                        <Collapse in={expandedRecord === record.id}>
                          <Box sx={{ p: 2, bgcolor: 'grey.50' }}>
                            <Grid container spacing={2}>
                              {/* Description complète */}
                              <Grid item xs={12} md={6}>
                                <Typography variant="subtitle2" gutterBottom>
                                  Description complète
                                </Typography>
                                <Typography variant="body2" paragraph>
                                  {record.description}
                                </Typography>
                              </Grid>

                              {/* Informations techniques */}
                              <Grid item xs={12} md={6}>
                                <Typography variant="subtitle2" gutterBottom>
                                  Informations techniques
                                </Typography>
                                <Box display="flex" flexDirection="column" gap={1}>
                                  <Typography variant="body2">
                                    <strong>ID Intervention:</strong> {record.id}
                                  </Typography>
                                  {record.workOrderId && (
                                    <Typography variant="body2">
                                      <strong>Ordre de travail:</strong> {record.workOrderId}
                                    </Typography>
                                  )}
                                  {record.completedAt && (
                                    <Typography variant="body2">
                                      <strong>Terminé le:</strong> {formatDate(record.completedAt)}
                                    </Typography>
                                  )}
                                  {record.nextMaintenanceDate && (
                                    <Typography variant="body2">
                                      <strong>Prochaine maintenance:</strong> {formatDate(record.nextMaintenanceDate)}
                                    </Typography>
                                  )}
                                </Box>
                              </Grid>

                              {/* Pièces utilisées */}
                              {record.partsUsed.length > 0 && (
                                <Grid item xs={12}>
                                  <Divider sx={{ my: 1 }} />
                                  <Typography variant="subtitle2" gutterBottom>
                                    <InventoryIcon fontSize="small" sx={{ mr: 1, verticalAlign: 'middle' }} />
                                    Pièces utilisées
                                  </Typography>
                                  <TableContainer component={Paper} variant="outlined" size="small">
                                    <Table size="small">
                                      <TableHead>
                                        <TableRow>
                                          <TableCell>Pièce</TableCell>
                                          <TableCell align="right">Quantité</TableCell>
                                          <TableCell>Unité</TableCell>
                                          <TableCell>Entrepôt</TableCell>
                                        </TableRow>
                                      </TableHead>
                                      <TableBody>
                                        {record.partsUsed.map((part, index) => (
                                          <TableRow key={index}>
                                            <TableCell>{part.materialName}</TableCell>
                                            <TableCell align="right">{part.quantity}</TableCell>
                                            <TableCell>{part.unit}</TableCell>
                                            <TableCell>{part.warehouseName}</TableCell>
                                          </TableRow>
                                        ))}
                                      </TableBody>
                                    </Table>
                                  </TableContainer>
                                </Grid>
                              )}

                              {/* Notes */}
                              {record.notes && (
                                <Grid item xs={12}>
                                  <Divider sx={{ my: 1 }} />
                                  <Typography variant="subtitle2" gutterBottom>
                                    <NotesIcon fontSize="small" sx={{ mr: 1, verticalAlign: 'middle' }} />
                                    Notes
                                  </Typography>
                                  <Typography variant="body2" sx={{ fontStyle: 'italic' }}>
                                    {record.notes}
                                  </Typography>
                                </Grid>
                              )}

                              {/* Actions */}
                              <Grid item xs={12}>
                                <Divider sx={{ my: 1 }} />
                                <Box display="flex" gap={1}>
                                  <Button
                                    size="small"
                                    variant="outlined"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openDetailDialog(record);
                                    }}
                                  >
                                    Voir détails
                                  </Button>
                                </Box>
                              </Grid>
                            </Grid>
                          </Box>
                        </Collapse>
                      </TableCell>
                    </TableRow>
                  </React.Fragment>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        {/* Detail Dialog */}
        <Dialog
          open={detailDialogOpen}
          onClose={closeDetailDialog}
          maxWidth="md"
          fullWidth
        >
          <DialogTitle>
            Détails de l'intervention
            {selectedRecord && (
              <Typography variant="subtitle2" color="text.secondary">
                {formatDate(selectedRecord.date)} - {selectedRecord.technician}
              </Typography>
            )}
          </DialogTitle>
          <DialogContent>
            {selectedRecord && (
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <Typography variant="h6" gutterBottom>
                    Informations générales
                  </Typography>
                  <Box display="flex" flexDirection="column" gap={1}>
                    <Typography><strong>Type:</strong> {
                      selectedRecord.type === 'preventive' ? 'Maintenance préventive' :
                      selectedRecord.type === 'corrective' ? 'Maintenance corrective' :
                      selectedRecord.type === 'emergency' ? 'Intervention d\'urgence' : selectedRecord.type
                    }</Typography>
                    <Typography><strong>Statut:</strong> {
                      selectedRecord.status === 'completed' ? 'Terminé' :
                      selectedRecord.status === 'in_progress' ? 'En cours' :
                      selectedRecord.status === 'scheduled' ? 'Planifié' :
                      selectedRecord.status === 'cancelled' ? 'Annulé' : selectedRecord.status
                    }</Typography>
                    <Typography><strong>Durée:</strong> {formatDuration(selectedRecord.duration)}</Typography>
                    {selectedRecord.cost && (
                      <Typography><strong>Coût:</strong> {formatCurrency(selectedRecord.cost)}</Typography>
                    )}
                  </Box>
                </Grid>
                <Grid item xs={12} md={6}>
                  <Typography variant="h6" gutterBottom>
                    Description
                  </Typography>
                  <Typography paragraph>
                    {selectedRecord.description}
                  </Typography>
                  {selectedRecord.notes && (
                    <>
                      <Typography variant="h6" gutterBottom>
                        Notes
                      </Typography>
                      <Typography paragraph sx={{ fontStyle: 'italic' }}>
                        {selectedRecord.notes}
                      </Typography>
                    </>
                  )}
                </Grid>
                {selectedRecord.partsUsed.length > 0 && (
                  <Grid item xs={12}>
                    <Typography variant="h6" gutterBottom>
                      Pièces utilisées
                    </Typography>
                    <TableContainer component={Paper} variant="outlined">
                      <Table>
                        <TableHead>
                          <TableRow>
                            <TableCell>Pièce</TableCell>
                            <TableCell align="right">Quantité</TableCell>
                            <TableCell>Unité</TableCell>
                            <TableCell>Entrepôt</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {selectedRecord.partsUsed.map((part, index) => (
                            <TableRow key={index}>
                              <TableCell>{part.materialName}</TableCell>
                              <TableCell align="right">{part.quantity}</TableCell>
                              <TableCell>{part.unit}</TableCell>
                              <TableCell>{part.warehouseName}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </Grid>
                )}
              </Grid>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={closeDetailDialog}>
              Fermer
            </Button>
          </DialogActions>
        </Dialog>
      </CardContent>
    </Card>
  );
};

export default MaintenanceHistory;