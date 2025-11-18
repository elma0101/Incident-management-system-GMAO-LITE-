import React, { useState } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Chip,
  Typography,
  Box,
  Alert,
  Collapse,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField
} from '@mui/material';
import {
  Warning,
  Error,
  Info,
  CheckCircle,
  ExpandMore,
  ExpandLess,
  Visibility,
  Close,
  Timeline,
  Speed,
  AccessTime,
  TrendingDown
} from '@mui/icons-material';
import { PerformanceAlert } from '../../services/equipmentPerformanceService';

interface EquipmentPerformanceAlertsProps {
  alerts: PerformanceAlert[];
  onAcknowledgeAlert?: (alertId: string, notes?: string) => void;
  onDismissAlert?: (alertId: string) => void;
  showAcknowledged?: boolean;
  className?: string;
}

interface AlertDetailsDialogProps {
  alert: PerformanceAlert | null;
  open: boolean;
  onClose: () => void;
  onAcknowledge?: (alertId: string, notes?: string) => void;
}

const AlertDetailsDialog: React.FC<AlertDetailsDialogProps> = ({
  alert,
  open,
  onClose,
  onAcknowledge
}) => {
  const [notes, setNotes] = useState('');

  const handleAcknowledge = () => {
    if (alert && onAcknowledge) {
      onAcknowledge(alert.id, notes);
      setNotes('');
      onClose();
    }
  };

  if (!alert) return null;

  const getAlertIcon = () => {
    switch (alert.type) {
      case 'mtbf_degraded':
        return <Timeline color="error" />;
      case 'mttr_increased':
        return <AccessTime color="error" />;
      case 'availability_low':
        return <Speed color="warning" />;
      case 'performance_poor':
        return <TrendingDown color="error" />;
      default:
        return <Warning color="warning" />;
    }
  };

  const getAlertTypeLabel = () => {
    switch (alert.type) {
      case 'mtbf_degraded':
        return 'MTBF Degraded';
      case 'mttr_increased':
        return 'MTTR Increased';
      case 'availability_low':
        return 'Low Availability';
      case 'performance_poor':
        return 'Poor Performance';
      default:
        return 'Performance Alert';
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Box display="flex" alignItems="center" gap={1}>
          {getAlertIcon()}
          <Typography variant="h6">{getAlertTypeLabel()}</Typography>
          <Chip
            size="small"
            label={alert.severity}
            color={alert.severity === 'critical' ? 'error' : 'warning'}
          />
        </Box>
      </DialogTitle>
      <DialogContent>
        <Box mb={2}>
          <Typography variant="body1" gutterBottom>
            {alert.message}
          </Typography>
        </Box>

        <Box mb={2}>
          <Typography variant="body2" color="textSecondary" gutterBottom>
            Alert Details:
          </Typography>
          <Box display="flex" justifyContent="space-between" mb={1}>
            <Typography variant="body2">Threshold:</Typography>
            <Typography variant="body2" fontWeight="bold">
              {alert.threshold}
              {alert.type.includes('availability') || alert.type.includes('performance') ? '%' : 'h'}
            </Typography>
          </Box>
          <Box display="flex" justifyContent="space-between" mb={1}>
            <Typography variant="body2">Current Value:</Typography>
            <Typography variant="body2" fontWeight="bold" color="error">
              {alert.currentValue.toFixed(1)}
              {alert.type.includes('availability') || alert.type.includes('performance') ? '%' : 'h'}
            </Typography>
          </Box>
          <Box display="flex" justifyContent="space-between">
            <Typography variant="body2">Created:</Typography>
            <Typography variant="body2">
              {alert.createdAt.toLocaleString()}
            </Typography>
          </Box>
        </Box>

        {onAcknowledge && !alert.acknowledged && (
          <TextField
            fullWidth
            multiline
            rows={3}
            label="Acknowledgment Notes (Optional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add notes about actions taken or planned..."
          />
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
        {onAcknowledge && !alert.acknowledged && (
          <Button onClick={handleAcknowledge} variant="contained" color="primary">
            Acknowledge Alert
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};

export const EquipmentPerformanceAlerts: React.FC<EquipmentPerformanceAlertsProps> = ({
  alerts,
  onAcknowledgeAlert,
  onDismissAlert,
  showAcknowledged = false,
  className
}) => {
  const [expandedAlerts, setExpandedAlerts] = useState<Set<string>>(new Set());
  const [selectedAlert, setSelectedAlert] = useState<PerformanceAlert | null>(null);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);

  const filteredAlerts = showAcknowledged 
    ? alerts 
    : alerts.filter(alert => !alert.acknowledged);

  const criticalAlerts = filteredAlerts.filter(alert => alert.severity === 'critical');
  const warningAlerts = filteredAlerts.filter(alert => alert.severity === 'warning');

  const toggleExpanded = (alertId: string) => {
    const newExpanded = new Set(expandedAlerts);
    if (newExpanded.has(alertId)) {
      newExpanded.delete(alertId);
    } else {
      newExpanded.add(alertId);
    }
    setExpandedAlerts(newExpanded);
  };

  const handleViewDetails = (alert: PerformanceAlert) => {
    setSelectedAlert(alert);
    setDetailsDialogOpen(true);
  };

  const getAlertIcon = (alert: PerformanceAlert) => {
    if (alert.acknowledged) {
      return <CheckCircle color="success" />;
    }
    
    switch (alert.severity) {
      case 'critical':
        return <Error color="error" />;
      case 'warning':
        return <Warning color="warning" />;
      default:
        return <Info color="info" />;
    }
  };

  const getAlertColor = (alert: PerformanceAlert) => {
    if (alert.acknowledged) return 'success';
    return alert.severity === 'critical' ? 'error' : 'warning';
  };

  if (filteredAlerts.length === 0) {
    return (
      <Card className={className}>
        <CardHeader title="Performance Alerts" />
        <CardContent>
          <Alert severity="success" icon={<CheckCircle />}>
            No performance alerts. Equipment is operating within normal parameters.
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className={className}>
        <CardHeader 
          title="Performance Alerts"
          subheader={`${criticalAlerts.length} critical, ${warningAlerts.length} warnings`}
        />
        <CardContent>
          {criticalAlerts.length > 0 && (
            <Alert severity="error" sx={{ mb: 2 }}>
              <Typography variant="body2" fontWeight="bold">
                {criticalAlerts.length} critical performance issue(s) require immediate attention
              </Typography>
            </Alert>
          )}

          <List>
            {filteredAlerts.map((alert) => (
              <React.Fragment key={alert.id}>
                <ListItem>
                  <ListItemIcon>
                    {getAlertIcon(alert)}
                  </ListItemIcon>
                  <ListItemText
                    primary={
                      <Box display="flex" alignItems="center" gap={1}>
                        <Typography variant="body1">
                          {alert.message}
                        </Typography>
                        <Chip
                          size="small"
                          label={alert.severity}
                          color={getAlertColor(alert)}
                        />
                      </Box>
                    }
                    secondary={
                      <Typography variant="body2" color="textSecondary">
                        {alert.createdAt.toLocaleString()}
                        {alert.acknowledged && ' • Acknowledged'}
                      </Typography>
                    }
                  />
                  <ListItemSecondaryAction>
                    <Box display="flex" alignItems="center">
                      <IconButton
                        size="small"
                        onClick={() => handleViewDetails(alert)}
                        title="View details"
                      >
                        <Visibility />
                      </IconButton>
                      {onDismissAlert && (
                        <IconButton
                          size="small"
                          onClick={() => onDismissAlert(alert.id)}
                          title="Dismiss alert"
                        >
                          <Close />
                        </IconButton>
                      )}
                      <IconButton
                        size="small"
                        onClick={() => toggleExpanded(alert.id)}
                      >
                        {expandedAlerts.has(alert.id) ? <ExpandLess /> : <ExpandMore />}
                      </IconButton>
                    </Box>
                  </ListItemSecondaryAction>
                </ListItem>

                <Collapse in={expandedAlerts.has(alert.id)} timeout="auto" unmountOnExit>
                  <Box sx={{ pl: 4, pr: 2, pb: 2 }}>
                    <Typography variant="body2" color="textSecondary" gutterBottom>
                      Performance Details:
                    </Typography>
                    <Box display="flex" justifyContent="space-between" mb={1}>
                      <Typography variant="body2">Threshold:</Typography>
                      <Typography variant="body2">
                        {alert.threshold}
                        {alert.type.includes('availability') || alert.type.includes('performance') ? '%' : 'h'}
                      </Typography>
                    </Box>
                    <Box display="flex" justifyContent="space-between" mb={1}>
                      <Typography variant="body2">Current Value:</Typography>
                      <Typography variant="body2" color="error">
                        {alert.currentValue.toFixed(1)}
                        {alert.type.includes('availability') || alert.type.includes('performance') ? '%' : 'h'}
                      </Typography>
                    </Box>
                    {onAcknowledgeAlert && !alert.acknowledged && (
                      <Button
                        size="small"
                        variant="outlined"
                        color="primary"
                        onClick={() => handleViewDetails(alert)}
                        sx={{ mt: 1 }}
                      >
                        Acknowledge Alert
                      </Button>
                    )}
                  </Box>
                </Collapse>
              </React.Fragment>
            ))}
          </List>
        </CardContent>
      </Card>

      <AlertDetailsDialog
        alert={selectedAlert}
        open={detailsDialogOpen}
        onClose={() => {
          setDetailsDialogOpen(false);
          setSelectedAlert(null);
        }}
        onAcknowledge={onAcknowledgeAlert}
      />
    </>
  );
};

export default EquipmentPerformanceAlerts;