import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  Alert,
  Box,
  Typography,
  Chip,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  Card,
  CardContent,
  Grid
} from '@mui/material';
import {
  Warning as WarningIcon,
  CheckCircle as CheckCircleIcon,
  Schedule as ScheduleIcon,
  Build as BuildIcon,
  Error as ErrorIcon,
  PowerOff as PowerOffIcon
} from '@mui/icons-material';
import { EquipmentStatus, MachineProps } from '../../types';
import { 
  equipmentStatusManager, 
  StatusChangeRequest, 
  StatusHistoryEntry,
  EquipmentAvailability 
} from '../../services/equipmentStatusManager';

interface EquipmentStatusManagerProps {
  equipment: MachineProps;
  open: boolean;
  onClose: () => void;
  onStatusChanged: (equipment: MachineProps) => void;
  currentUserRole: string;
}

const statusIcons = {
  [EquipmentStatus.OPERATIONAL]: <CheckCircleIcon color="success" />,
  [EquipmentStatus.MAINTENANCE]: <BuildIcon color="warning" />,
  [EquipmentStatus.BREAKDOWN]: <ErrorIcon color="error" />,
  [EquipmentStatus.STANDBY]: <ScheduleIcon color="info" />,
  [EquipmentStatus.TESTING]: <WarningIcon color="warning" />,
  [EquipmentStatus.DECOMMISSIONED]: <PowerOffIcon color="disabled" />
};

const statusColors = {
  [EquipmentStatus.OPERATIONAL]: 'success',
  [EquipmentStatus.MAINTENANCE]: 'warning',
  [EquipmentStatus.BREAKDOWN]: 'error',
  [EquipmentStatus.STANDBY]: 'info',
  [EquipmentStatus.TESTING]: 'warning',
  [EquipmentStatus.DECOMMISSIONED]: 'default'
} as const;

export const EquipmentStatusManager: React.FC<EquipmentStatusManagerProps> = ({
  equipment,
  open,
  onClose,
  onStatusChanged,
  currentUserRole
}) => {
  const [selectedStatus, setSelectedStatus] = useState<EquipmentStatus>(
    equipment.status as EquipmentStatus
  );
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [statusHistory, setStatusHistory] = useState<StatusHistoryEntry[]>([]);
  const [availability, setAvailability] = useState<EquipmentAvailability | null>(null);
  const [validationResult, setValidationResult] = useState<{
    isValid: boolean;
    errors: string[];
  } | null>(null);

  useEffect(() => {
    if (open && equipment) {
      loadStatusHistory();
      checkAvailability();
      setSelectedStatus(equipment.status as EquipmentStatus);
      setReason('');
      setNotes('');
      setErrors([]);
      setValidationResult(null);
    }
  }, [open, equipment]);

  useEffect(() => {
    if (selectedStatus !== equipment.status) {
      validateStatusChange();
    } else {
      setValidationResult(null);
    }
  }, [selectedStatus, equipment.status, currentUserRole]);

  const loadStatusHistory = () => {
    const history = equipmentStatusManager.getStatusHistory(equipment.id);
    setStatusHistory(history);
  };

  const checkAvailability = () => {
    const availabilityInfo = equipmentStatusManager.checkEquipmentAvailability(equipment);
    setAvailability(availabilityInfo);
  };

  const validateStatusChange = () => {
    const result = equipmentStatusManager.validateStatusTransition(
      equipment,
      selectedStatus,
      currentUserRole
    );
    setValidationResult(result);
  };

  const handleStatusChange = async () => {
    if (!reason.trim()) {
      setErrors(['Reason is required for status change']);
      return;
    }

    if (validationResult && !validationResult.isValid) {
      setErrors(validationResult.errors);
      return;
    }

    setLoading(true);
    setErrors([]);

    try {
      const request: StatusChangeRequest = {
        equipmentId: equipment.id,
        newStatus: selectedStatus,
        reason: reason.trim(),
        requestedBy: 'current-user', // Would come from auth context
        notes: notes.trim() || undefined
      };

      const result = await equipmentStatusManager.requestStatusChange(request);

      if (result.success) {
        if (result.requiresApproval) {
          // Show success message for approval request
          alert('Status change request submitted for approval');
        } else {
          // Status changed immediately
          const updatedEquipment = {
            ...equipment,
            status: selectedStatus,
            updatedAt: new Date()
          };
          onStatusChanged(updatedEquipment);
        }
        onClose();
      } else {
        setErrors(result.errors || ['Failed to change status']);
      }
    } catch (error) {
      console.error('Error changing status:', error);
      setErrors(['An unexpected error occurred']);
    } finally {
      setLoading(false);
    }
  };

  const getStatusOptions = (): EquipmentStatus[] => {
    // Return all possible status values for selection
    return Object.values(EquipmentStatus);
  };

  const formatDuration = (minutes?: number): string => {
    if (!minutes) return 'N/A';
    
    if (minutes < 60) {
      return `${minutes}m`;
    } else if (minutes < 1440) {
      const hours = Math.floor(minutes / 60);
      const remainingMinutes = minutes % 60;
      return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
    } else {
      const days = Math.floor(minutes / 1440);
      const remainingHours = Math.floor((minutes % 1440) / 60);
      return remainingHours > 0 ? `${days}d ${remainingHours}h` : `${days}d`;
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        <Box display="flex" alignItems="center" gap={1}>
          {statusIcons[equipment.status as EquipmentStatus]}
          <Typography variant="h6">
            Equipment Status Management - {equipment.name}
          </Typography>
        </Box>
      </DialogTitle>

      <DialogContent>
        <Grid container spacing={3}>
          {/* Current Status and Availability */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Current Status
                </Typography>
                <Box display="flex" alignItems="center" gap={1} mb={2}>
                  {statusIcons[equipment.status as EquipmentStatus]}
                  <Chip
                    label={equipment.status}
                    color={statusColors[equipment.status as EquipmentStatus]}
                    variant="outlined"
                  />
                </Box>

                {availability && (
                  <Box>
                    <Typography variant="subtitle2" gutterBottom>
                      Availability for Task Assignment
                    </Typography>
                    <Alert 
                      severity={availability.isAvailable ? 'success' : 'warning'}
                      sx={{ mb: 1 }}
                    >
                      {availability.isAvailable ? 'Available' : 'Not Available'}
                      {availability.reason && ` - ${availability.reason}`}
                    </Alert>
                    
                    {availability.restrictions && availability.restrictions.length > 0 && (
                      <Box>
                        <Typography variant="caption" display="block" gutterBottom>
                          Restrictions:
                        </Typography>
                        <List dense>
                          {availability.restrictions.map((restriction, index) => (
                            <ListItem key={index} sx={{ py: 0 }}>
                              <ListItemText 
                                primary={restriction}
                                primaryTypographyProps={{ variant: 'caption' }}
                              />
                            </ListItem>
                          ))}
                        </List>
                      </Box>
                    )}
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>

          {/* Status Change Form */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Change Status
                </Typography>

                <FormControl fullWidth margin="normal">
                  <InputLabel>New Status</InputLabel>
                  <Select
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value as EquipmentStatus)}
                    label="New Status"
                  >
                    {getStatusOptions().map((status) => (
                      <MenuItem key={status} value={status}>
                        <Box display="flex" alignItems="center" gap={1}>
                          {statusIcons[status]}
                          {status}
                        </Box>
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <TextField
                  fullWidth
                  label="Reason for Change"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  margin="normal"
                  required
                  multiline
                  rows={2}
                  placeholder="Explain why this status change is needed..."
                />

                <TextField
                  fullWidth
                  label="Additional Notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  margin="normal"
                  multiline
                  rows={2}
                  placeholder="Optional additional information..."
                />

                {/* Validation Results */}
                {validationResult && !validationResult.isValid && (
                  <Alert severity="error" sx={{ mt: 2 }}>
                    <Typography variant="subtitle2" gutterBottom>
                      Status change not allowed:
                    </Typography>
                    <ul style={{ margin: 0, paddingLeft: 20 }}>
                      {validationResult.errors.map((error, index) => (
                        <li key={index}>{error}</li>
                      ))}
                    </ul>
                  </Alert>
                )}

                {/* General Errors */}
                {errors.length > 0 && (
                  <Alert severity="error" sx={{ mt: 2 }}>
                    <ul style={{ margin: 0, paddingLeft: 20 }}>
                      {errors.map((error, index) => (
                        <li key={index}>{error}</li>
                      ))}
                    </ul>
                  </Alert>
                )}
              </CardContent>
            </Card>
          </Grid>

          {/* Status History */}
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Status History
                </Typography>
                
                {statusHistory.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    No status history available
                  </Typography>
                ) : (
                  <List>
                    {statusHistory.map((entry, index) => (
                      <React.Fragment key={entry.id}>
                        <ListItem alignItems="flex-start">
                          <ListItemIcon>
                            {statusIcons[entry.toStatus]}
                          </ListItemIcon>
                          <ListItemText
                            primary={
                              <Box display="flex" alignItems="center" gap={1}>
                                <Typography variant="subtitle2">
                                  {entry.fromStatus} → {entry.toStatus}
                                </Typography>
                                <Chip
                                  label={formatDuration(entry.duration)}
                                  size="small"
                                  variant="outlined"
                                />
                              </Box>
                            }
                            secondary={
                              <Box>
                                <Typography variant="body2" color="text.secondary">
                                  {entry.reason}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  Changed by {entry.changedBy} on{' '}
                                  {entry.changedAt.toLocaleDateString()}{' '}
                                  {entry.changedAt.toLocaleTimeString()}
                                  {entry.approvedBy && ` • Approved by ${entry.approvedBy}`}
                                </Typography>
                                {entry.notes && (
                                  <Typography variant="caption" display="block" sx={{ mt: 0.5 }}>
                                    Notes: {entry.notes}
                                  </Typography>
                                )}
                              </Box>
                            }
                          />
                        </ListItem>
                        {index < statusHistory.length - 1 && <Divider />}
                      </React.Fragment>
                    ))}
                  </List>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>
          Cancel
        </Button>
        <Button
          onClick={handleStatusChange}
          variant="contained"
          disabled={
            loading || 
            selectedStatus === equipment.status || 
            !reason.trim() ||
            (validationResult && !validationResult.isValid)
          }
        >
          {loading ? 'Changing...' : 'Change Status'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};