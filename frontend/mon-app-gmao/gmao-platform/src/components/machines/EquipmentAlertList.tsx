import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Chip,
  IconButton,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Collapse,
  Alert,
  Tooltip,
  Badge
} from '@mui/material';
import {
  Warning as WarningIcon,
  Error as ErrorIcon,
  Info as InfoIcon,
  CheckCircle as CheckCircleIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  Check as CheckIcon,
  Build as BuildIcon,
  Schedule as ScheduleIcon,
  Security as SecurityIcon,
  TrendingDown as TrendingDownIcon
} from '@mui/icons-material';
import { EquipmentAlert, AlertAcknowledgment, AlertResolution } from '../../types';
import { equipmentAlertService } from '../../services/equipmentAlertService';

interface EquipmentAlertListProps {
  equipmentId?: string;
  showResolved?: boolean;
  maxItems?: number;
  onAlertClick?: (alert: EquipmentAlert) => void;
}

const EquipmentAlertList: React.FC<EquipmentAlertListProps> = ({
  equipmentId,
  showResolved = false,
  maxItems,
  onAlertClick
}) => {
  const [alerts, setAlerts] = useState<EquipmentAlert[]>([]);
  const [expandedAlert, setExpandedAlert] = useState<string | null>(null);
  const [acknowledgeDialog, setAcknowledgeDialog] = useState<{
    open: boolean;
    alert: EquipmentAlert | null;
  }>({ open: false, alert: null });
  const [resolveDialog, setResolveDialog] = useState<{
    open: boolean;
    alert: EquipmentAlert | null;
  }>({ open: false, alert: null });
  const [acknowledgmentNotes, setAcknowledgmentNotes] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [actionsTaken, setActionsTaken] = useState('');

  useEffect(() => {
    loadAlerts();
  }, [equipmentId, showResolved]);

  const loadAlerts = () => {
    try {
      let alertList: EquipmentAlert[];
      
      if (showResolved) {
        alertList = equipmentId 
          ? equipmentAlertService.getEquipmentAlerts(equipmentId)
          : equipmentAlertService.getActiveAlerts();
      } else {
        alertList = equipmentAlertService.getActiveAlerts(equipmentId);
      }

      if (maxItems) {
        alertList = alertList.slice(0, maxItems);
      }

      setAlerts(alertList);
    } catch (error) {
      console.error('Error loading alerts:', error);
      setAlerts([]);
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical':
        return <ErrorIcon color="error" />;
      case 'error':
        return <ErrorIcon color="warning" />;
      case 'warning':
        return <WarningIcon color="warning" />;
      case 'info':
        return <InfoIcon color="info" />;
      default:
        return <InfoIcon />;
    }
  };

  const getSeverityColor = (severity: string): 'error' | 'warning' | 'info' | 'success' => {
    switch (severity) {
      case 'critical':
        return 'error';
      case 'error':
        return 'error';
      case 'warning':
        return 'warning';
      case 'info':
        return 'info';
      default:
        return 'info';
    }
  };

  const getAlertTypeIcon = (type: string) => {
    switch (type) {
      case 'maintenance_due':
      case 'overdue_maintenance':
        return <BuildIcon />;
      case 'warranty_expiring':
        return <SecurityIcon />;
      case 'performance_degraded':
        return <TrendingDownIcon />;
      case 'anomaly_detected':
        return <WarningIcon />;
      default:
        return <InfoIcon />;
    }
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  const handleAcknowledge = (alert: EquipmentAlert) => {
    setAcknowledgeDialog({ open: true, alert });
    setAcknowledgmentNotes('');
  };

  const handleResolve = (alert: EquipmentAlert) => {
    setResolveDialog({ open: true, alert });
    setResolutionNotes('');
    setActionsTaken('');
  };

  const confirmAcknowledge = () => {
    if (!acknowledgeDialog.alert) return;

    const acknowledgment: AlertAcknowledgment = {
      alertId: acknowledgeDialog.alert.id,
      acknowledgedBy: 'current_user', // This should come from auth context
      acknowledgedAt: new Date(),
      notes: acknowledgmentNotes || undefined
    };

    const success = equipmentAlertService.acknowledgeAlert(
      acknowledgeDialog.alert.id,
      acknowledgment
    );

    if (success) {
      loadAlerts();
      setAcknowledgeDialog({ open: false, alert: null });
    }
  };

  const confirmResolve = () => {
    if (!resolveDialog.alert) return;

    const resolution: AlertResolution = {
      alertId: resolveDialog.alert.id,
      resolvedBy: 'current_user', // This should come from auth context
      resolvedAt: new Date(),
      resolutionNotes,
      actionsTaken: actionsTaken.split('\n').filter(action => action.trim())
    };

    const success = equipmentAlertService.resolveAlert(
      resolveDialog.alert.id,
      resolution
    );

    if (success) {
      loadAlerts();
      setResolveDialog({ open: false, alert: null });
    }
  };

  const toggleExpanded = (alertId: string) => {
    setExpandedAlert(expandedAlert === alertId ? null : alertId);
  };

  if (alerts.length === 0) {
    return (
      <Card>
        <CardContent>
          <Box display="flex" alignItems="center" gap={1}>
            <CheckCircleIcon color="success" />
            <Typography variant="body2" color="text.secondary">
              No active alerts
            </Typography>
          </Box>
        </CardContent>
      </Card>
    );
  }

  return (
    <Box>
      <List>
        {alerts.map((alert) => (
          <Card key={alert.id} sx={{ mb: 1 }}>
            <ListItem
              button
              onClick={() => {
                if (onAlertClick) {
                  onAlertClick(alert);
                } else {
                  toggleExpanded(alert.id);
                }
              }}
            >
              <Box display="flex" alignItems="center" gap={1} mr={2}>
                <Badge
                  color={getSeverityColor(alert.severity)}
                  variant="dot"
                  invisible={alert.acknowledged}
                >
                  {getAlertTypeIcon(alert.type)}
                </Badge>
              </Box>
              
              <ListItemText
                primary={
                  <Box display="flex" alignItems="center" gap={1}>
                    <Typography variant="subtitle2">
                      {alert.title}
                    </Typography>
                    <Chip
                      label={alert.severity}
                      size="small"
                      color={getSeverityColor(alert.severity)}
                      variant={alert.acknowledged ? "outlined" : "filled"}
                    />
                    {alert.acknowledged && (
                      <Chip
                        label="Acknowledged"
                        size="small"
                        color="success"
                        variant="outlined"
                        icon={<CheckIcon />}
                      />
                    )}
                    {alert.resolved && (
                      <Chip
                        label="Resolved"
                        size="small"
                        color="success"
                        variant="filled"
                        icon={<CheckCircleIcon />}
                      />
                    )}
                  </Box>
                }
                secondary={
                  <>
                    {alert.message}
                    <br />
                    <span style={{ fontSize: '0.75rem', color: 'rgba(0, 0, 0, 0.6)' }}>
                      Created: {formatDate(alert.createdAt)}
                      {alert.dueDate && (
                        <> • Due: {formatDate(alert.dueDate)}</>
                      )}
                    </span>
                  </>
                }
              />
              
              <ListItemSecondaryAction>
                <Box display="flex" gap={1}>
                  {!alert.acknowledged && (
                    <Tooltip title="Acknowledge Alert">
                      <IconButton
                        size="small"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAcknowledge(alert);
                        }}
                      >
                        <CheckIcon />
                      </IconButton>
                    </Tooltip>
                  )}
                  {alert.acknowledged && !alert.resolved && (
                    <Tooltip title="Resolve Alert">
                      <IconButton
                        size="small"
                        color="success"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleResolve(alert);
                        }}
                      >
                        <CheckCircleIcon />
                      </IconButton>
                    </Tooltip>
                  )}
                  <IconButton
                    size="small"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleExpanded(alert.id);
                    }}
                  >
                    {expandedAlert === alert.id ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                  </IconButton>
                </Box>
              </ListItemSecondaryAction>
            </ListItem>
            
            <Collapse in={expandedAlert === alert.id}>
              <CardContent sx={{ pt: 0 }}>
                {alert.description && (
                  <Typography variant="body2" paragraph>
                    {alert.description}
                  </Typography>
                )}
                
                {alert.metadata && (
                  <Box mb={2}>
                    <Typography variant="caption" color="text.secondary">
                      Additional Information:
                    </Typography>
                    <Box component="pre" sx={{ fontSize: '0.75rem', mt: 1 }}>
                      {JSON.stringify(alert.metadata, null, 2)}
                    </Box>
                  </Box>
                )}
                
                {alert.acknowledged && (
                  <Alert severity="info" sx={{ mb: 1 }}>
                    Acknowledged by {alert.acknowledgedBy} on {alert.acknowledgedAt && formatDate(alert.acknowledgedAt)}
                    {alert.metadata?.acknowledgmentNotes && (
                      <Typography variant="body2" sx={{ mt: 1 }}>
                        Notes: {alert.metadata.acknowledgmentNotes}
                      </Typography>
                    )}
                  </Alert>
                )}
                
                {alert.resolved && (
                  <Alert severity="success">
                    Resolved by {alert.resolvedBy} on {alert.resolvedAt && formatDate(alert.resolvedAt)}
                    {alert.resolutionNotes && (
                      <Typography variant="body2" sx={{ mt: 1 }}>
                        Resolution: {alert.resolutionNotes}
                      </Typography>
                    )}
                    {alert.metadata?.actionsTaken && (
                      <Box sx={{ mt: 1 }}>
                        <Typography variant="caption">Actions Taken:</Typography>
                        <ul>
                          {alert.metadata.actionsTaken.map((action: string, index: number) => (
                            <li key={index}>
                              <Typography variant="body2">{action}</Typography>
                            </li>
                          ))}
                        </ul>
                      </Box>
                    )}
                  </Alert>
                )}
              </CardContent>
            </Collapse>
          </Card>
        ))}
      </List>

      {/* Acknowledge Dialog */}
      <Dialog
        open={acknowledgeDialog.open}
        onClose={() => setAcknowledgeDialog({ open: false, alert: null })}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Acknowledge Alert</DialogTitle>
        <DialogContent>
          <Typography variant="body2" paragraph>
            Are you sure you want to acknowledge this alert?
          </Typography>
          <Typography variant="subtitle2" gutterBottom>
            {acknowledgeDialog.alert?.title}
          </Typography>
          <Typography variant="body2" color="text.secondary" paragraph>
            {acknowledgeDialog.alert?.message}
          </Typography>
          <TextField
            fullWidth
            multiline
            rows={3}
            label="Notes (optional)"
            value={acknowledgmentNotes}
            onChange={(e) => setAcknowledgmentNotes(e.target.value)}
            placeholder="Add any notes about this acknowledgment..."
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAcknowledgeDialog({ open: false, alert: null })}>
            Cancel
          </Button>
          <Button onClick={confirmAcknowledge} variant="contained">
            Acknowledge
          </Button>
        </DialogActions>
      </Dialog>

      {/* Resolve Dialog */}
      <Dialog
        open={resolveDialog.open}
        onClose={() => setResolveDialog({ open: false, alert: null })}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Resolve Alert</DialogTitle>
        <DialogContent>
          <Typography variant="body2" paragraph>
            Please provide details about how this alert was resolved.
          </Typography>
          <Typography variant="subtitle2" gutterBottom>
            {resolveDialog.alert?.title}
          </Typography>
          <Typography variant="body2" color="text.secondary" paragraph>
            {resolveDialog.alert?.message}
          </Typography>
          
          <TextField
            fullWidth
            multiline
            rows={3}
            label="Resolution Notes *"
            value={resolutionNotes}
            onChange={(e) => setResolutionNotes(e.target.value)}
            placeholder="Describe how the issue was resolved..."
            required
            sx={{ mb: 2 }}
          />
          
          <TextField
            fullWidth
            multiline
            rows={4}
            label="Actions Taken"
            value={actionsTaken}
            onChange={(e) => setActionsTaken(e.target.value)}
            placeholder="List the specific actions taken (one per line)..."
            helperText="Enter each action on a separate line"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setResolveDialog({ open: false, alert: null })}>
            Cancel
          </Button>
          <Button 
            onClick={confirmResolve} 
            variant="contained"
            disabled={!resolutionNotes.trim()}
          >
            Resolve
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default EquipmentAlertList;