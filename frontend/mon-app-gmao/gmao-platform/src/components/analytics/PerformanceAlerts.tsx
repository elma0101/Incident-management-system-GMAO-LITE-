import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Alert,
  AlertTitle,
  Button,
  Chip,
  Grid,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  IconButton,
  Collapse,
  Badge
} from '@mui/material';
import {
  Warning,
  Error,
  Info,
  CheckCircle,
  ExpandMore,
  ExpandLess,
  Close,
  TrendingDown,
  Build,
  Schedule,
  Star
} from '@mui/icons-material';
import { PerformanceAlert } from '../../types';

interface PerformanceAlertsProps {
  alerts: PerformanceAlert[];
  onAcknowledgeAlert: (alertId: string) => void;
  onViewDetails?: (alert: PerformanceAlert) => void;
}

export const PerformanceAlerts: React.FC<PerformanceAlertsProps> = ({
  alerts,
  onAcknowledgeAlert,
  onViewDetails
}) => {
  const [expanded, setExpanded] = useState(false);
  const [selectedAlert, setSelectedAlert] = useState<PerformanceAlert | null>(null);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);

  const unacknowledgedAlerts = alerts.filter(alert => !alert.acknowledged);
  const acknowledgedAlerts = alerts.filter(alert => alert.acknowledged);

  const getAlertIcon = (type: string, severity: string) => {
    const iconProps = { 
      color: severity === 'critical' ? 'error' : severity === 'high' ? 'error' : severity === 'medium' ? 'warning' : 'info' 
    } as any;

    switch (type) {
      case 'efficiency_drop':
        return <TrendingDown {...iconProps} />;
      case 'quality_issue':
        return <Star {...iconProps} />;
      case 'material_waste':
        return <Build {...iconProps} />;
      case 'deadline_risk':
        return <Schedule {...iconProps} />;
      default:
        return <Warning {...iconProps} />;
    }
  };

  const getAlertSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'error';
      case 'high':
        return 'error';
      case 'medium':
        return 'warning';
      default:
        return 'info';
    }
  };

  const getAlertTypeLabel = (type: string) => {
    switch (type) {
      case 'efficiency_drop':
        return 'Efficiency Drop';
      case 'quality_issue':
        return 'Quality Issue';
      case 'material_waste':
        return 'Material Waste';
      case 'deadline_risk':
        return 'Deadline Risk';
      default:
        return 'Performance Alert';
    }
  };

  const handleViewDetails = (alert: PerformanceAlert) => {
    setSelectedAlert(alert);
    setDetailsDialogOpen(true);
    if (onViewDetails) {
      onViewDetails(alert);
    }
  };

  const handleAcknowledge = (alertId: string) => {
    onAcknowledgeAlert(alertId);
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  if (alerts.length === 0) {
    return (
      <Card>
        <CardContent>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <CheckCircle color="success" />
            <Typography variant="h6">
              No Performance Alerts
            </Typography>
          </Box>
          <Typography variant="body2" color="text.secondary">
            All performance metrics are within acceptable ranges.
          </Typography>
        </CardContent>
      </Card>
    );
  }

  return (
    <Box>
      <Card>
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6">
              Performance Alerts
            </Typography>
            <Badge badgeContent={unacknowledgedAlerts.length} color="error">
              <Button
                variant="outlined"
                size="small"
                onClick={() => setExpanded(!expanded)}
                endIcon={expanded ? <ExpandLess /> : <ExpandMore />}
              >
                {expanded ? 'Collapse' : 'View All'}
              </Button>
            </Badge>
          </Box>

          {/* Unacknowledged Alerts */}
          {unacknowledgedAlerts.length > 0 && (
            <Box sx={{ mb: 2 }}>
              <Typography variant="subtitle2" gutterBottom>
                Requires Attention ({unacknowledgedAlerts.length})
              </Typography>
              <Grid container spacing={2}>
                {unacknowledgedAlerts.slice(0, expanded ? undefined : 3).map((alert) => (
                  <Grid item xs={12} key={alert.id}>
                    <Alert
                      severity={getAlertSeverityColor(alert.severity) as any}
                      action={
                        <Box sx={{ display: 'flex', gap: 1 }}>
                          <Button
                            size="small"
                            onClick={() => handleViewDetails(alert)}
                          >
                            Details
                          </Button>
                          <Button
                            size="small"
                            variant="contained"
                            onClick={() => handleAcknowledge(alert.id)}
                          >
                            Acknowledge
                          </Button>
                        </Box>
                      }
                    >
                      <AlertTitle>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          {getAlertIcon(alert.type, alert.severity)}
                          {getAlertTypeLabel(alert.type)}
                          <Chip
                            label={alert.severity.toUpperCase()}
                            size="small"
                            color={getAlertSeverityColor(alert.severity) as any}
                          />
                        </Box>
                      </AlertTitle>
                      <Typography variant="body2">
                        {alert.message}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {formatDate(alert.createdAt)}
                      </Typography>
                    </Alert>
                  </Grid>
                ))}
              </Grid>
            </Box>
          )}

          {/* Acknowledged Alerts */}
          <Collapse in={expanded}>
            {acknowledgedAlerts.length > 0 && (
              <Box>
                <Typography variant="subtitle2" gutterBottom>
                  Acknowledged ({acknowledgedAlerts.length})
                </Typography>
                <List dense>
                  {acknowledgedAlerts.map((alert) => (
                    <ListItem
                      key={alert.id}
                      sx={{ 
                        bgcolor: 'grey.50', 
                        borderRadius: 1, 
                        mb: 1,
                        opacity: 0.7
                      }}
                      secondaryAction={
                        <IconButton
                          edge="end"
                          size="small"
                          onClick={() => handleViewDetails(alert)}
                        >
                          <Info />
                        </IconButton>
                      }
                    >
                      <ListItemIcon>
                        {getAlertIcon(alert.type, alert.severity)}
                      </ListItemIcon>
                      <ListItemText
                        primary={
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Typography variant="body2">
                              {alert.message}
                            </Typography>
                            <Chip
                              label="Acknowledged"
                              size="small"
                              color="success"
                              variant="outlined"
                            />
                          </Box>
                        }
                        secondary={
                          <Typography variant="caption">
                            Created: {formatDate(alert.createdAt)}
                            {alert.acknowledgedAt && (
                              <> • Acknowledged: {formatDate(alert.acknowledgedAt)}</>
                            )}
                          </Typography>
                        }
                      />
                    </ListItem>
                  ))}
                </List>
              </Box>
            )}
          </Collapse>
        </CardContent>
      </Card>

      {/* Alert Details Dialog */}
      <Dialog
        open={detailsDialogOpen}
        onClose={() => setDetailsDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6">
              Alert Details
            </Typography>
            <IconButton onClick={() => setDetailsDialogOpen(false)}>
              <Close />
            </IconButton>
          </Box>
        </DialogTitle>
        
        {selectedAlert && (
          <DialogContent>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                  {getAlertIcon(selectedAlert.type, selectedAlert.severity)}
                  <Box>
                    <Typography variant="h6">
                      {getAlertTypeLabel(selectedAlert.type)}
                    </Typography>
                    <Chip
                      label={selectedAlert.severity.toUpperCase()}
                      size="small"
                      color={getAlertSeverityColor(selectedAlert.severity) as any}
                    />
                  </Box>
                </Box>
              </Grid>

              <Grid item xs={12}>
                <Typography variant="body1" gutterBottom>
                  {selectedAlert.message}
                </Typography>
              </Grid>

              <Grid item xs={6}>
                <Typography variant="subtitle2" gutterBottom>
                  Threshold
                </Typography>
                <Typography variant="body2">
                  {selectedAlert.threshold}
                </Typography>
              </Grid>

              <Grid item xs={6}>
                <Typography variant="subtitle2" gutterBottom>
                  Actual Value
                </Typography>
                <Typography variant="body2" color="error">
                  {selectedAlert.actualValue}
                </Typography>
              </Grid>

              <Grid item xs={6}>
                <Typography variant="subtitle2" gutterBottom>
                  Created
                </Typography>
                <Typography variant="body2">
                  {formatDate(selectedAlert.createdAt)}
                </Typography>
              </Grid>

              <Grid item xs={6}>
                <Typography variant="subtitle2" gutterBottom>
                  Status
                </Typography>
                <Chip
                  label={selectedAlert.acknowledged ? 'Acknowledged' : 'Pending'}
                  color={selectedAlert.acknowledged ? 'success' : 'warning'}
                  size="small"
                />
              </Grid>

              {selectedAlert.acknowledgedAt && (
                <>
                  <Grid item xs={6}>
                    <Typography variant="subtitle2" gutterBottom>
                      Acknowledged
                    </Typography>
                    <Typography variant="body2">
                      {formatDate(selectedAlert.acknowledgedAt)}
                    </Typography>
                  </Grid>

                  {selectedAlert.acknowledgedBy && (
                    <Grid item xs={6}>
                      <Typography variant="subtitle2" gutterBottom>
                        Acknowledged By
                      </Typography>
                      <Typography variant="body2">
                        {selectedAlert.acknowledgedBy}
                      </Typography>
                    </Grid>
                  )}
                </>
              )}
            </Grid>
          </DialogContent>
        )}

        <DialogActions>
          {selectedAlert && !selectedAlert.acknowledged && (
            <Button
              variant="contained"
              onClick={() => {
                handleAcknowledge(selectedAlert.id);
                setDetailsDialogOpen(false);
              }}
            >
              Acknowledge Alert
            </Button>
          )}
          <Button onClick={() => setDetailsDialogOpen(false)}>
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default PerformanceAlerts;