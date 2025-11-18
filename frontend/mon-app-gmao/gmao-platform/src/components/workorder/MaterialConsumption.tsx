import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Typography,
  Button,
  TextField,
  Autocomplete,
  Card,
  CardContent,
  IconButton,
  Chip,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  InputAdornment,
  Tooltip,
  Badge,
  CircularProgress
} from '@mui/material';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  Edit as EditIcon,
  Warning as WarningIcon,
  CheckCircle as CheckCircleIcon,
  Inventory as InventoryIcon,
  Refresh as RefreshIcon,
  Assignment as ReservationIcon,
  Undo as ReturnIcon
} from '@mui/icons-material';
import { MaterialRequirement, MaterialConsumption, MaterialReservation } from '../../types';
import { useInventory } from '../../hooks/useGmaoApi';
import { useMaterialManagement, useMaterialAvailability } from '../../hooks/useInventoryIntegration';
import { useLanguage } from '../../contexts/LanguageContext';

interface MaterialConsumptionProps {
  workOrderId: string;
  requiredMaterials: MaterialRequirement[];
  consumedMaterials: MaterialConsumption[];
  onMaterialConsume: (consumption: MaterialConsumption) => void;
  onMaterialReturn: (consumptionId: string, quantity: number) => void;
  onMaterialEdit: (consumptionId: string, updates: Partial<MaterialConsumption>) => void;
  onMaterialRemove: (consumptionId: string) => void;
  readOnly?: boolean;
  enableReservations?: boolean;
  enableReturns?: boolean;
}

interface InventoryItem {
  id: string;
  title: string;
  code: string;
  description: string;
  availableQuantity: number;
  minimumQuantity: number;
  warehouse: string;
  area: string;
  type: string;
  unit: string;
  cost?: number;
}

interface MaterialConsumptionFormData {
  materialId: string;
  materialName: string;
  quantityUsed: number;
  unit: string;
  warehouseId: string;
  warehouseName: string;
  cost?: number;
  notes?: string;
}

const MaterialConsumptionComponent: React.FC<MaterialConsumptionProps> = ({
  workOrderId,
  requiredMaterials,
  consumedMaterials,
  onMaterialConsume,
  onMaterialReturn,
  onMaterialEdit,
  onMaterialRemove,
  readOnly = false,
  enableReservations = true,
  enableReturns = true
}) => {
  const { t } = useLanguage();
  const { data: inventoryData, loading: inventoryLoading, error: inventoryError } = useInventory();
  
  // Enhanced inventory integration hooks
  const {
    reservations,
    reservationsLoading,
    reservationsError,
    reserveMaterials,
    consumption: realTimeConsumption,
    consumptionLoading,
    consumeMaterial,
    returnMaterial,
    lowStockAlerts,
    checkMaterialAvailability,
    refetchReservations,
    refetchConsumption
  } = useMaterialManagement(workOrderId);
  
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isReservationDialogOpen, setIsReservationDialogOpen] = useState(false);
  const [isReturnDialogOpen, setIsReturnDialogOpen] = useState(false);
  const [editingConsumption, setEditingConsumption] = useState<MaterialConsumption | null>(null);
  const [returningConsumption, setReturningConsumption] = useState<MaterialConsumption | null>(null);
  const [formData, setFormData] = useState<MaterialConsumptionFormData>({
    materialId: '',
    materialName: '',
    quantityUsed: 0,
    unit: '',
    warehouseId: '',
    warehouseName: '',
    cost: 0,
    notes: ''
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [returnQuantity, setReturnQuantity] = useState(0);
  const [returnReason, setReturnReason] = useState('');
  const [returnCondition, setReturnCondition] = useState<'good' | 'damaged' | 'expired'>('good');
  const [availabilityChecking, setAvailabilityChecking] = useState(false);

  // Transform inventory data to our format
  const inventoryItems: InventoryItem[] = useMemo(() => {
    if (!inventoryData) return [];
    return inventoryData.map((item: any) => ({
      id: item.id,
      title: item.title,
      code: item.code,
      description: item.description,
      availableQuantity: item.availableQuantity,
      minimumQuantity: item.minimumQuantity,
      warehouse: item.warehouse,
      area: item.area,
      type: item.type,
      unit: item.unit,
      cost: item.cost || 0
    }));
  }, [inventoryData]);

  // Get unique warehouses from inventory
  const warehouses = useMemo(() => {
    const warehouseSet = new Set(inventoryItems.map(item => item.warehouse));
    return Array.from(warehouseSet).map(warehouse => ({
      id: warehouse.toLowerCase().replace(/\s+/g, '-'),
      name: warehouse
    }));
  }, [inventoryItems]);

  // Filter materials by selected warehouse
  const availableMaterials = useMemo(() => {
    if (!formData.warehouseId) return inventoryItems;
    const selectedWarehouse = warehouses.find(w => w.id === formData.warehouseId);
    if (!selectedWarehouse) return inventoryItems;
    return inventoryItems.filter(item => item.warehouse === selectedWarehouse.name);
  }, [inventoryItems, formData.warehouseId, warehouses]);

  // Calculate total cost of consumed materials
  const totalCost = useMemo(() => {
    return consumedMaterials.reduce((total, consumption) => {
      return total + (consumption.cost || 0);
    }, 0);
  }, [consumedMaterials]);

  // Check if required materials are fulfilled
  const materialFulfillment = useMemo(() => {
    return requiredMaterials.map(required => {
      const consumed = consumedMaterials
        .filter(c => c.materialId === required.materialId)
        .reduce((total, c) => total + c.quantityUsed, 0);
      
      return {
        ...required,
        consumedQuantity: consumed,
        isFulfilled: consumed >= required.requiredQuantity,
        isOverConsumed: consumed > required.requiredQuantity
      };
    });
  }, [requiredMaterials, consumedMaterials]);

  const resetForm = () => {
    setFormData({
      materialId: '',
      materialName: '',
      quantityUsed: 0,
      unit: '',
      warehouseId: '',
      warehouseName: '',
      cost: 0,
      notes: ''
    });
    setFormErrors({});
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.materialId) {
      errors.materialId = 'Material selection is required';
    }

    if (!formData.warehouseId) {
      errors.warehouseId = 'Warehouse selection is required';
    }

    if (formData.quantityUsed <= 0) {
      errors.quantityUsed = 'Quantity must be greater than 0';
    }

    // Check availability including reservations
    if (formData.materialId && formData.warehouseId) {
      const selectedMaterial = inventoryItems.find(item => 
        item.id === formData.materialId && 
        item.warehouse === warehouses.find(w => w.id === formData.warehouseId)?.name
      );
      
      if (selectedMaterial) {
        const hasReservation = reservations.some(r => 
          r.materialId === formData.materialId && 
          r.warehouseId === formData.warehouseId && 
          r.status === 'active'
        );
        
        const availableQuantity = selectedMaterial.availableQuantity;
        
        if (formData.quantityUsed > availableQuantity && !hasReservation) {
          errors.quantityUsed = `Insufficient inventory. Available: ${availableQuantity} ${selectedMaterial.unit}`;
        } else if (formData.quantityUsed > availableQuantity && hasReservation) {
          // Allow consumption if there's a reservation, but warn about over-consumption
          const reservedQuantity = reservations
            .filter(r => r.materialId === formData.materialId && r.warehouseId === formData.warehouseId && r.status === 'active')
            .reduce((sum, r) => sum + r.quantity, 0);
          
          if (formData.quantityUsed > reservedQuantity) {
            errors.quantityUsed = `Exceeds reserved quantity. Reserved: ${reservedQuantity} ${selectedMaterial.unit}`;
          }
        }
      }
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleMaterialSelect = async (material: InventoryItem | null) => {
    if (material) {
      setFormData(prev => ({
        ...prev,
        materialId: material.id,
        materialName: material.title,
        unit: material.unit,
        cost: material.cost || 0
      }));

      // Check real-time availability
      if (formData.warehouseId) {
        setAvailabilityChecking(true);
        try {
          await checkMaterialAvailability(material.id, formData.warehouseId);
        } catch (error) {
          console.warn('Failed to check material availability:', error);
        } finally {
          setAvailabilityChecking(false);
        }
      }
    } else {
      setFormData(prev => ({
        ...prev,
        materialId: '',
        materialName: '',
        unit: '',
        cost: 0
      }));
    }
  };

  const handleWarehouseSelect = async (warehouseId: string) => {
    const warehouse = warehouses.find(w => w.id === warehouseId);
    setFormData(prev => ({
      ...prev,
      warehouseId,
      warehouseName: warehouse?.name || '',
      // Reset material selection when warehouse changes
      materialId: '',
      materialName: '',
      unit: '',
      cost: 0
    }));

    // Check availability for current material if selected
    if (formData.materialId) {
      setAvailabilityChecking(true);
      try {
        await checkMaterialAvailability(formData.materialId, warehouseId);
      } catch (error) {
        console.warn('Failed to check material availability:', error);
      } finally {
        setAvailabilityChecking(false);
      }
    }
  };

  const handleQuantityChange = (quantity: number) => {
    setFormData(prev => {
      const newQuantity = Math.max(0, quantity);
      const selectedMaterial = inventoryItems.find(item => item.id === prev.materialId);
      const unitCost = selectedMaterial?.cost || 0;
      
      return {
        ...prev,
        quantityUsed: newQuantity,
        cost: unitCost * newQuantity
      };
    });
  };

  const handleAddMaterial = async () => {
    if (!validateForm()) return;

    try {
      // Use the integrated inventory service for consumption
      const consumption = await consumeMaterial(
        formData.materialId,
        formData.quantityUsed,
        formData.warehouseId,
        'current_user', // This should come from auth context
        formData.notes
      );

      // Also call the parent callback for compatibility
      onMaterialConsume(consumption);
      setIsAddDialogOpen(false);
      resetForm();
    } catch (error) {
      setFormErrors({ general: error instanceof Error ? error.message : 'Failed to consume material' });
    }
  };

  const handleEditMaterial = (consumption: MaterialConsumption) => {
    setEditingConsumption(consumption);
    setFormData({
      materialId: consumption.materialId,
      materialName: consumption.materialName,
      quantityUsed: consumption.quantityUsed,
      unit: consumption.unit,
      warehouseId: consumption.warehouseId,
      warehouseName: consumption.warehouseName,
      cost: consumption.cost || 0,
      notes: consumption.notes || ''
    });
    setIsEditDialogOpen(true);
  };

  const handleUpdateMaterial = () => {
    if (!validateForm() || !editingConsumption) return;

    const updates: Partial<MaterialConsumption> = {
      quantityUsed: formData.quantityUsed,
      cost: formData.cost,
      notes: formData.notes
    };

    onMaterialEdit(editingConsumption.id, updates);
    setIsEditDialogOpen(false);
    setEditingConsumption(null);
    resetForm();
  };

  const handleReserveMaterials = async () => {
    try {
      await reserveMaterials(requiredMaterials);
      setIsReservationDialogOpen(false);
    } catch (error) {
      console.error('Failed to reserve materials:', error);
    }
  };

  const handleReturnMaterial = async () => {
    if (!returningConsumption || returnQuantity <= 0) return;

    try {
      await returnMaterial(
        returningConsumption.materialId,
        returnQuantity,
        returningConsumption.warehouseId,
        'current_user', // This should come from auth context
        returnReason,
        returnCondition
      );

      // Also call the parent callback for compatibility
      onMaterialReturn(returningConsumption.id, returnQuantity);
      
      setIsReturnDialogOpen(false);
      setReturningConsumption(null);
      setReturnQuantity(0);
      setReturnReason('');
      setReturnCondition('good');
    } catch (error) {
      console.error('Failed to return material:', error);
    }
  };

  const openReturnDialog = (consumption: MaterialConsumption) => {
    setReturningConsumption(consumption);
    setReturnQuantity(Math.min(1, consumption.quantityUsed));
    setIsReturnDialogOpen(true);
  };

  const renderMaterialDialog = (isEdit: boolean = false) => (
    <Dialog 
      open={isEdit ? isEditDialogOpen : isAddDialogOpen} 
      onClose={() => {
        if (isEdit) {
          setIsEditDialogOpen(false);
          setEditingConsumption(null);
        } else {
          setIsAddDialogOpen(false);
        }
        resetForm();
      }}
      maxWidth="md"
      fullWidth
    >
      <DialogTitle>
        {isEdit ? 'Edit Material Consumption' : 'Add Material Consumption'}
      </DialogTitle>
      <DialogContent>
        <Grid container spacing={2} sx={{ mt: 1 }}>
          {/* Warehouse Selection */}
          <Grid item xs={12} md={6}>
            <FormControl fullWidth error={!!formErrors.warehouseId}>
              <InputLabel id="warehouse-select-label">Warehouse</InputLabel>
              <Select
                labelId="warehouse-select-label"
                value={formData.warehouseId}
                onChange={(e) => handleWarehouseSelect(e.target.value)}
                label="Warehouse"
                disabled={isEdit} // Don't allow warehouse change during edit
              >
                {warehouses.map((warehouse) => (
                  <MenuItem key={warehouse.id} value={warehouse.id}>
                    {warehouse.name}
                  </MenuItem>
                ))}
              </Select>
              {formErrors.warehouseId && (
                <Typography variant="caption" color="error" sx={{ mt: 0.5 }}>
                  {formErrors.warehouseId}
                </Typography>
              )}
            </FormControl>
          </Grid>

          {/* Material Selection */}
          <Grid item xs={12} md={6}>
            <Autocomplete
              options={availableMaterials}
              getOptionLabel={(option) => `${option.title} (${option.code})`}
              value={availableMaterials.find(item => item.id === formData.materialId) || null}
              onChange={(_, value) => handleMaterialSelect(value)}
              disabled={!formData.warehouseId || isEdit} // Don't allow material change during edit
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Material"
                  error={!!formErrors.materialId}
                  helperText={formErrors.materialId}
                />
              )}
              renderOption={(props, option) => (
                <Box component="li" {...props}>
                  <Box>
                    <Typography variant="body2">
                      {option.title} ({option.code})
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Available: {option.availableQuantity} {option.unit}
                      {option.availableQuantity <= option.minimumQuantity && (
                        <Chip 
                          size="small" 
                          label="Low Stock" 
                          color="warning" 
                          sx={{ ml: 1 }}
                        />
                      )}
                    </Typography>
                  </Box>
                </Box>
              )}
            />
          </Grid>

          {/* Quantity Input */}
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              label="Quantity Used"
              type="number"
              value={formData.quantityUsed}
              onChange={(e) => handleQuantityChange(Number(e.target.value))}
              error={!!formErrors.quantityUsed}
              helperText={formErrors.quantityUsed}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    {formData.unit}
                  </InputAdornment>
                )
              }}
            />
          </Grid>

          {/* Cost Display */}
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              label="Total Cost"
              value={formData.cost?.toFixed(2) || '0.00'}
              InputProps={{
                readOnly: true,
                startAdornment: <InputAdornment position="start">€</InputAdornment>
              }}
            />
          </Grid>

          {/* Notes */}
          <Grid item xs={12}>
            <TextField
              fullWidth
              label="Notes"
              multiline
              rows={2}
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
            />
          </Grid>

          {/* Real-time Availability Check */}
          {formData.materialId && formData.warehouseId && (
            <Grid item xs={12}>
              {availabilityChecking ? (
                <Box display="flex" alignItems="center" gap={1}>
                  <CircularProgress size={16} />
                  <Typography variant="body2">Checking availability...</Typography>
                </Box>
              ) : (() => {
                const selectedMaterial = inventoryItems.find(item => 
                  item.id === formData.materialId && 
                  item.warehouse === warehouses.find(w => w.id === formData.warehouseId)?.name
                );
                
                if (!selectedMaterial) return null;

                const isLowStock = selectedMaterial.availableQuantity <= selectedMaterial.minimumQuantity;
                const isInsufficient = formData.quantityUsed > selectedMaterial.availableQuantity;
                const hasReservation = reservations.some(r => 
                  r.materialId === formData.materialId && 
                  r.warehouseId === formData.warehouseId && 
                  r.status === 'active'
                );

                return (
                  <Alert 
                    severity={isInsufficient ? "error" : isLowStock ? "warning" : "info"}
                    icon={isInsufficient ? <WarningIcon /> : isLowStock ? <WarningIcon /> : <CheckCircleIcon />}
                  >
                    <Typography variant="body2">
                      Available: {selectedMaterial.availableQuantity} {selectedMaterial.unit}
                      {hasReservation && " (Reserved for this work order)"}
                      {isLowStock && " (Low Stock)"}
                      {isInsufficient && " - Insufficient quantity available"}
                    </Typography>
                    {lowStockAlerts.some(alert => alert.id === selectedMaterial.id) && (
                      <Typography variant="caption" color="warning.main">
                        This material is on the low stock alert list
                      </Typography>
                    )}
                  </Alert>
                );
              })()}
            </Grid>
          )}
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button 
          onClick={() => {
            if (isEdit) {
              setIsEditDialogOpen(false);
              setEditingConsumption(null);
            } else {
              setIsAddDialogOpen(false);
            }
            resetForm();
          }}
        >
          Cancel
        </Button>
        <Button 
          onClick={isEdit ? handleUpdateMaterial : handleAddMaterial}
          variant="contained"
          disabled={!formData.materialId || !formData.warehouseId || formData.quantityUsed <= 0}
        >
          {isEdit ? 'Update' : 'Add'}
        </Button>
      </DialogActions>
    </Dialog>
  );

  if (inventoryLoading) {
    return (
      <Card>
        <CardContent>
          <Typography>Loading inventory data...</Typography>
        </CardContent>
      </Card>
    );
  }

  if (inventoryError) {
    return (
      <Card>
        <CardContent>
          <Alert severity="error">
            Failed to load inventory data. Material consumption functionality is limited.
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="h6" display="flex" alignItems="center" gap={1}>
            <InventoryIcon />
            Material Consumption
            {lowStockAlerts.length > 0 && (
              <Badge badgeContent={lowStockAlerts.length} color="warning">
                <WarningIcon color="warning" />
              </Badge>
            )}
          </Typography>
          {!readOnly && (
            <Box display="flex" gap={1}>
              {enableReservations && requiredMaterials.length > 0 && (
                <Button
                  variant="outlined"
                  startIcon={<ReservationIcon />}
                  onClick={() => setIsReservationDialogOpen(true)}
                  disabled={reservationsLoading}
                >
                  {reservationsLoading ? <CircularProgress size={20} /> : 'Reserve Materials'}
                </Button>
              )}
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => setIsAddDialogOpen(true)}
                disabled={inventoryItems.length === 0 || consumptionLoading}
              >
                {consumptionLoading ? <CircularProgress size={20} /> : 'Add Material'}
              </Button>
              <IconButton onClick={() => { refetchReservations(); refetchConsumption(); }}>
                <RefreshIcon />
              </IconButton>
            </Box>
          )}
        </Box>

        {/* Material Reservations */}
        {enableReservations && reservations.length > 0 && (
          <Box mb={3}>
            <Typography variant="subtitle2" gutterBottom display="flex" alignItems="center" gap={1}>
              <ReservationIcon />
              Material Reservations
            </Typography>
            <Grid container spacing={1}>
              {reservations.map((reservation) => (
                <Grid item key={reservation.id}>
                  <Chip
                    label={`${reservation.materialName}: ${reservation.quantity} ${reservation.unit} (${reservation.status})`}
                    color={reservation.status === 'active' ? 'primary' : 'default'}
                    size="small"
                    variant={reservation.status === 'active' ? 'filled' : 'outlined'}
                  />
                </Grid>
              ))}
            </Grid>
          </Box>
        )}

        {/* Low Stock Alerts */}
        {lowStockAlerts.length > 0 && (
          <Box mb={3}>
            <Alert severity="warning" icon={<WarningIcon />}>
              <Typography variant="subtitle2" gutterBottom>
                Low Stock Alert
              </Typography>
              <Typography variant="body2">
                {lowStockAlerts.length} materials are below minimum stock levels
              </Typography>
            </Alert>
          </Box>
        )}

        {/* Required Materials Overview */}
        {requiredMaterials.length > 0 && (
          <Box mb={3}>
            <Typography variant="subtitle2" gutterBottom>
              Required Materials
            </Typography>
            <Grid container spacing={1}>
              {materialFulfillment.map((material) => (
                <Grid item key={material.materialId}>
                  <Chip
                    label={`${material.materialName}: ${material.consumedQuantity}/${material.requiredQuantity} ${material.unit}`}
                    color={
                      material.isOverConsumed ? "warning" :
                      material.isFulfilled ? "success" : "default"
                    }
                    size="small"
                    icon={
                      material.isOverConsumed ? <WarningIcon /> :
                      material.isFulfilled ? <CheckCircleIcon /> : undefined
                    }
                  />
                </Grid>
              ))}
            </Grid>
          </Box>
        )}

        <Divider sx={{ my: 2 }} />

        {/* Consumed Materials List */}
        {consumedMaterials.length === 0 ? (
          <Box textAlign="center" py={4}>
            <Typography color="text.secondary">
              No materials consumed yet
            </Typography>
          </Box>
        ) : (
          <List>
            {consumedMaterials.map((consumption) => (
              <ListItem key={consumption.id} divider>
                <ListItemText
                  primary={
                    <Box display="flex" alignItems="center" gap={1}>
                      <Typography variant="body1">
                        {consumption.materialName}
                      </Typography>
                      <Chip 
                        size="small" 
                        label={consumption.warehouseName} 
                        variant="outlined" 
                      />
                    </Box>
                  }
                  secondary={
                    <Box>
                      <Typography variant="body2" color="text.secondary">
                        Quantity: {consumption.quantityUsed} {consumption.unit}
                        {consumption.cost !== undefined && ` • Cost: €${consumption.cost.toFixed(2)}`}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Consumed: {consumption.consumedAt.toLocaleString()}
                        {consumption.notes && ` • ${consumption.notes}`}
                      </Typography>
                    </Box>
                  }
                />
                {!readOnly && (
                  <ListItemSecondaryAction>
                    {enableReturns && (
                      <Tooltip title="Return Material">
                        <IconButton 
                          edge="end" 
                          onClick={() => openReturnDialog(consumption)}
                          sx={{ mr: 1 }}
                          color="info"
                        >
                          <ReturnIcon />
                        </IconButton>
                      </Tooltip>
                    )}
                    <Tooltip title="Edit">
                      <IconButton 
                        edge="end" 
                        onClick={() => handleEditMaterial(consumption)}
                        sx={{ mr: 1 }}
                      >
                        <EditIcon />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Remove">
                      <IconButton 
                        edge="end" 
                        onClick={() => onMaterialRemove(consumption.id)}
                        color="error"
                      >
                        <DeleteIcon />
                      </IconButton>
                    </Tooltip>
                  </ListItemSecondaryAction>
                )}
              </ListItem>
            ))}
          </List>
        )}

        {/* Total Cost Summary - Always show */}
        <Box mt={2} p={2} bgcolor="grey.50" borderRadius={1}>
          <Typography variant="h6" textAlign="right">
            Total Material Cost: €{totalCost.toFixed(2)}
          </Typography>
        </Box>

        {/* Material Dialogs */}
        {renderMaterialDialog(false)}
        {renderMaterialDialog(true)}

        {/* Material Reservation Dialog */}
        <Dialog 
          open={isReservationDialogOpen} 
          onClose={() => setIsReservationDialogOpen(false)}
          maxWidth="md"
          fullWidth
        >
          <DialogTitle>Reserve Required Materials</DialogTitle>
          <DialogContent>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Reserve all required materials for this work order to ensure availability.
            </Typography>
            
            <List>
              {requiredMaterials.map((material) => (
                <ListItem key={material.materialId} divider>
                  <ListItemText
                    primary={material.materialName}
                    secondary={`Required: ${material.requiredQuantity} ${material.unit}${material.isOptional ? ' (Optional)' : ''}`}
                  />
                  <Chip 
                    label={material.isOptional ? 'Optional' : 'Required'} 
                    size="small"
                    color={material.isOptional ? 'default' : 'primary'}
                  />
                </ListItem>
              ))}
            </List>

            {reservationsError && (
              <Alert severity="error" sx={{ mt: 2 }}>
                {reservationsError}
              </Alert>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setIsReservationDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleReserveMaterials}
              variant="contained"
              disabled={reservationsLoading || requiredMaterials.length === 0}
            >
              {reservationsLoading ? <CircularProgress size={20} /> : 'Reserve Materials'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Material Return Dialog */}
        <Dialog 
          open={isReturnDialogOpen} 
          onClose={() => {
            setIsReturnDialogOpen(false);
            setReturningConsumption(null);
            setReturnQuantity(0);
            setReturnReason('');
            setReturnCondition('good');
          }}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>Return Material</DialogTitle>
          <DialogContent>
            {returningConsumption && (
              <Box>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Return unused {returningConsumption.materialName} to inventory.
                </Typography>
                
                <Grid container spacing={2} sx={{ mt: 1 }}>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="Return Quantity"
                      type="number"
                      value={returnQuantity}
                      onChange={(e) => setReturnQuantity(Math.min(
                        returningConsumption.quantityUsed,
                        Math.max(0, Number(e.target.value))
                      ))}
                      inputProps={{
                        min: 0,
                        max: returningConsumption.quantityUsed,
                        step: 0.1
                      }}
                      InputProps={{
                        endAdornment: (
                          <InputAdornment position="end">
                            {returningConsumption.unit}
                          </InputAdornment>
                        )
                      }}
                      helperText={`Maximum: ${returningConsumption.quantityUsed} ${returningConsumption.unit}`}
                    />
                  </Grid>

                  <Grid item xs={12}>
                    <FormControl fullWidth>
                      <InputLabel>Condition</InputLabel>
                      <Select
                        value={returnCondition}
                        onChange={(e) => setReturnCondition(e.target.value as 'good' | 'damaged' | 'expired')}
                        label="Condition"
                      >
                        <MenuItem value="good">Good</MenuItem>
                        <MenuItem value="damaged">Damaged</MenuItem>
                        <MenuItem value="expired">Expired</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>

                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      label="Return Reason"
                      multiline
                      rows={2}
                      value={returnReason}
                      onChange={(e) => setReturnReason(e.target.value)}
                      placeholder="Optional reason for return..."
                    />
                  </Grid>
                </Grid>
              </Box>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => {
              setIsReturnDialogOpen(false);
              setReturningConsumption(null);
              setReturnQuantity(0);
              setReturnReason('');
              setReturnCondition('good');
            }}>
              Cancel
            </Button>
            <Button 
              onClick={handleReturnMaterial}
              variant="contained"
              disabled={!returningConsumption || returnQuantity <= 0}
            >
              Return Material
            </Button>
          </DialogActions>
        </Dialog>
      </CardContent>
    </Card>
  );
};

export default MaterialConsumptionComponent;