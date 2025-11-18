import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Chip,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Alert,
  Divider,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  Warning as WarningIcon,
  Error as ErrorIcon,
  TrendingDown as TrendingDownIcon,
  Thermostat as ThermostatIcon,
  Vibration as VibrationIcon,
  VolumeUp as VolumeUpIcon,
  Speed as SpeedIcon,
  ExpandMore as ExpandMoreIcon,
  Assignment as AssignmentIcon,
  Build as BuildIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon
} from '@mui/icons-material';
import { EquipmentAnomaly, MachineProps, TroubleshootingGuide } from '../../types';
import { equipmentAlertService } from '../../services/equipmentAlertService';
import { troubleshootingGuideService } from '../../services/troubleshootingGuideService';

interface EquipmentAnomalyDetectorProps {
  equipment: MachineProps;
  onAnomalyUpdate?: (anomalies: EquipmentAnomaly[]) => void;
}

const EquipmentAnomalyDetector: React.FC<EquipmentAnomalyDetectorProps> = ({
  equipment,
  onAnomalyUpdate
}) => {
  const [anomalies, setAnomalies] = useState<EquipmentAnomaly[]>([]);
  const [troubleshootingGuides, setTroubleshootingGuides] = useState<TroubleshootingGuide[]>([]);
  const [selectedAnomaly, setSelectedAnomaly] = useState<EquipmentAnomaly | null>(null);
  const [guideDialog, setGuideDialog] = useState(false);
  const [updateDialog, setUpdateDialog] = useState(false);
  const [updateNotes, setUpdateNotes] = useState('');
  const [newStatus, setNewStatus] = useState<'investigating' | 'resolved' | 'false_positive'>('investigating');

  useEffect(() => {
    loadAnomalies();
  }, [equipment.id]);

  const loadAnomalies = () => {
    const equipmentAnomalies = equipmentAlertService.getEquipmentAnomalies(equipment.id);
    setAnomalies(equipmentAnomalies);
    
    if (onAnomalyUpdate) {
      onAnomalyUpdate(equipmentAnomalies);
    }
  };

  const getAnomalyIcon = (type: string) => {
    switch (type) {
      case 'temperature':
        return <ThermostatIcon />;
      case 'vibration':
        return <VibrationIcon />;
      case 'noise':
        return <VolumeUpIcon />;
      case 'performance':
        return <TrendingDownIcon />;
      case 'efficiency':
        return <SpeedIcon />;
      default:
        return <WarningIcon />;
    }
  };

  const getSeverityColor = (severity: string): 'error' | 'warning' | 'info' | 'success' => {
    switch (severity) {
      case 'critical':
        return 'error';
      case 'high':
        return 'error';
      case 'medium':
        return 'warning';
      case 'low':
        return 'info';
      default:
        return 'info';
    }
  };

  const getStatusColor = (status: string): 'error' | 'warning' | 'info' | 'success' => {
    switch (status) {
      case 'active':
        return 'error';
      case 'investigating':
        return 'warning';
      case 'resolved':
        return 'success';
      case 'false_positive':
        return 'info';
      default:
        return 'info';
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

  const handleViewTroubleshooting = (anomaly: EquipmentAnomaly) => {
    setSelectedAnomaly(anomaly);
    
    // Get recommended troubleshooting guides
    const guides = troubleshootingGuideService.recommendGuides(anomaly, equipment);
    setTroubleshootingGuides(guides);
    setGuideDialog(true);
  };

  const handleUpdateStatus = (anomaly: EquipmentAnomaly) => {
    setSelectedAnomaly(anomaly);
    setNewStatus('investigating');
    setUpdateNotes('');
    setUpdateDialog(true);
  };

  const confirmStatusUpdate = () => {
    if (!selectedAnomaly) return;

    // Update anomaly status (this would typically call an API)
    const updatedAnomaly = {
      ...selectedAnomaly,
      status: newStatus,
      notes: updateNotes || selectedAnomaly.notes
    };

    // Update in service (in a real app, this would be an API call)
    // For now, we'll just reload the anomalies
    loadAnomalies();
    setUpdateDialog(false);
  };

  const runAnomalyDetection = () => {
    // Simulate performance metrics for demonstration
    const mockMetrics = [
      {
        id: 'metric_1',
        equipmentId: equipment.id,
        metricType: 'efficiency' as const,
        value: 65, // Below normal
        unit: '%',
        timestamp: new Date(),
        threshold: { min: 80, target: 90 },
        status: 'warning' as const
      },
      {
        id: 'metric_2',
        equipmentId: equipment.id,
        metricType: 'availability' as const,
        value: 82, // Below normal
        unit: '%',
        timestamp: new Date(),
        threshold: { min: 90, target: 95 },
        status: 'warning' as const
      }
    ];

    // Run anomaly detection
    const detectedAnomalies = equipmentAlertService.detectAnomalies(equipment, mockMetrics);
    
    if (detectedAnomalies.length > 0) {
      loadAnomalies();
    }
  };

  const activeAnomalies = anomalies.filter(a => a.status === 'active');
  const investigatingAnomalies = anomalies.filter(a => a.status === 'investigating');
  const resolvedAnomalies = anomalies.filter(a => a.status === 'resolved');

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="h6">Anomaly Detection</Typography>
        <Button
          variant="outlined"
          onClick={runAnomalyDetection}
          startIcon={<BuildIcon />}
        >
          Run Detection
        </Button>
      </Box>

      {anomalies.length === 0 ? (
        <Card>
          <CardContent>
            <Box display="flex" alignItems="center" gap={1}>
              <CheckCircleIcon color="success" />
              <Typography variant="body2" color="text.secondary">
                No anomalies detected
              </Typography>
            </Box>
          </CardContent>
        </Card>
      ) : (
        <Box>
          {/* Active Anomalies */}
          {activeAnomalies.length > 0 && (
            <Card sx={{ mb: 2 }}>
              <CardContent>
                <Typography variant="subtitle1" color="error" gutterBottom>
                  Active Anomalies ({activeAnomalies.length})
                </Typography>
                <List dense>
                  {activeAnomalies.map((anomaly) => (
                    <ListItem key={anomaly.id}>
                      <ListItemIcon>
                        {getAnomalyIcon(anomaly.type)}
                      </ListItemIcon>
                      <ListItemText
                        primary={
                          <Box display="flex" alignItems="center" gap={1}>
                            <Typography variant="subtitle2">
                              {anomaly.description}
                            </Typography>
                            <Chip
                              label={anomaly.severity}
                              size="small"
                              color={getSeverityColor(anomaly.severity)}
                            />
                            <Chip
                              label={anomaly.status}
                              size="small"
                              color={getStatusColor(anomaly.status)}
                              variant="outlined"
                            />
                          </Box>
                        }
                        secondary={`Detected: ${formatDate(anomaly.detectedAt)}`}
                      />
                      <Box display="flex" gap={1}>
                        <Tooltip title="View Troubleshooting Guide">
                          <IconButton
                            size="small"
                            onClick={() => handleViewTroubleshooting(anomaly)}
                          >
                            <AssignmentIcon />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Update Status">
                          <IconButton
                            size="small"
                            onClick={() => handleUpdateStatus(anomaly)}
                          >
                            <BuildIcon />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </ListItem>
                  ))}
                </List>
              </CardContent>
            </Card>
          )}

          {/* Investigating Anomalies */}
          {investigatingAnomalies.length > 0 && (
            <Card sx={{ mb: 2 }}>
              <CardContent>
                <Typography variant="subtitle1" color="warning.main" gutterBottom>
                  Under Investigation ({investigatingAnomalies.length})
                </Typography>
                <List dense>
                  {investigatingAnomalies.map((anomaly) => (
                    <ListItem key={anomaly.id}>
                      <ListItemIcon>
                        {getAnomalyIcon(anomaly.type)}
                      </ListItemIcon>
                      <ListItemText
                        primary={
                          <Box display="flex" alignItems="center" gap={1}>
                            <Typography variant="subtitle2">
                              {anomaly.description}
                            </Typography>
                            <Chip
                              label={anomaly.severity}
                              size="small"
                              color={getSeverityColor(anomaly.severity)}
                            />
                            <Chip
                              label={anomaly.status}
                              size="small"
                              color={getStatusColor(anomaly.status)}
                              variant="outlined"
                            />
                          </Box>
                        }
                        secondary={
                          <Box>
                            <Typography variant="caption">
                              Detected: {formatDate(anomaly.detectedAt)}
                            </Typography>
                            {anomaly.assignedTo && (
                              <Typography variant="caption" display="block">
                                Assigned to: {anomaly.assignedTo}
                              </Typography>
                            )}
                          </Box>
                        }
                      />
                      <Box display="flex" gap={1}>
                        <Tooltip title="View Troubleshooting Guide">
                          <IconButton
                            size="small"
                            onClick={() => handleViewTroubleshooting(anomaly)}
                          >
                            <AssignmentIcon />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Update Status">
                          <IconButton
                            size="small"
                            onClick={() => handleUpdateStatus(anomaly)}
                          >
                            <BuildIcon />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </ListItem>
                  ))}
                </List>
              </CardContent>
            </Card>
          )}

          {/* Resolved Anomalies (Collapsible) */}
          {resolvedAnomalies.length > 0 && (
            <Accordion>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography variant="subtitle1" color="success.main">
                  Resolved Anomalies ({resolvedAnomalies.length})
                </Typography>
              </AccordionSummary>
              <AccordionDetails>
                <List dense>
                  {resolvedAnomalies.map((anomaly) => (
                    <ListItem key={anomaly.id}>
                      <ListItemIcon>
                        <CheckCircleIcon color="success" />
                      </ListItemIcon>
                      <ListItemText
                        primary={
                          <Box display="flex" alignItems="center" gap={1}>
                            <Typography variant="subtitle2">
                              {anomaly.description}
                            </Typography>
                            <Chip
                              label="resolved"
                              size="small"
                              color="success"
                              variant="outlined"
                            />
                          </Box>
                        }
                        secondary={`Detected: ${formatDate(anomaly.detectedAt)}`}
                      />
                    </ListItem>
                  ))}
                </List>
              </AccordionDetails>
            </Accordion>
          )}
        </Box>
      )}

      {/* Troubleshooting Guide Dialog */}
      <Dialog
        open={guideDialog}
        onClose={() => setGuideDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          Troubleshooting Guide
          {selectedAnomaly && (
            <Typography variant="subtitle2" color="text.secondary">
              {selectedAnomaly.description}
            </Typography>
          )}
        </DialogTitle>
        <DialogContent>
          {selectedAnomaly && (
            <Box>
              {/* Anomaly Details */}
              <Card sx={{ mb: 2 }}>
                <CardContent>
                  <Typography variant="subtitle2" gutterBottom>
                    Anomaly Details
                  </Typography>
                  
                  <Box mb={2}>
                    <Typography variant="caption" color="text.secondary">
                      Symptoms:
                    </Typography>
                    <List dense>
                      {selectedAnomaly.symptoms.map((symptom, index) => (
                        <ListItem key={index} sx={{ py: 0 }}>
                          <Typography variant="body2">• {symptom}</Typography>
                        </ListItem>
                      ))}
                    </List>
                  </Box>

                  <Box mb={2}>
                    <Typography variant="caption" color="text.secondary">
                      Possible Causes:
                    </Typography>
                    <List dense>
                      {selectedAnomaly.possibleCauses.map((cause, index) => (
                        <ListItem key={index} sx={{ py: 0 }}>
                          <Typography variant="body2">• {cause}</Typography>
                        </ListItem>
                      ))}
                    </List>
                  </Box>

                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      Recommended Actions:
                    </Typography>
                    <List dense>
                      {selectedAnomaly.recommendedActions.map((action, index) => (
                        <ListItem key={index} sx={{ py: 0 }}>
                          <Typography variant="body2">• {action}</Typography>
                        </ListItem>
                      ))}
                    </List>
                  </Box>
                </CardContent>
              </Card>

              {/* Troubleshooting Guides */}
              {troubleshootingGuides.length > 0 ? (
                <Box>
                  <Typography variant="subtitle2" gutterBottom>
                    Recommended Troubleshooting Guides
                  </Typography>
                  {troubleshootingGuides.map((guide) => (
                    <Accordion key={guide.id}>
                      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                        <Box>
                          <Typography variant="subtitle2">
                            {guide.title}
                          </Typography>
                          <Box display="flex" gap={1} mt={0.5}>
                            <Chip
                              label={guide.difficulty}
                              size="small"
                              variant="outlined"
                            />
                            <Chip
                              label={`${guide.estimatedTime} min`}
                              size="small"
                              variant="outlined"
                            />
                          </Box>
                        </Box>
                      </AccordionSummary>
                      <AccordionDetails>
                        <Typography variant="body2" paragraph>
                          {guide.description}
                        </Typography>
                        
                        <Typography variant="subtitle3" gutterBottom>
                          Steps:
                        </Typography>
                        <List dense>
                          {guide.steps.map((step) => (
                            <ListItem key={step.id}>
                              <ListItemText
                                primary={`${step.order}. ${step.title}`}
                                secondary={step.description}
                              />
                            </ListItem>
                          ))}
                        </List>

                        {guide.safetyWarnings.length > 0 && (
                          <Alert severity="warning" sx={{ mt: 2 }}>
                            <Typography variant="subtitle3">Safety Warnings:</Typography>
                            <ul>
                              {guide.safetyWarnings.map((warning, index) => (
                                <li key={index}>
                                  <Typography variant="body2">{warning}</Typography>
                                </li>
                              ))}
                            </ul>
                          </Alert>
                        )}
                      </AccordionDetails>
                    </Accordion>
                  ))}
                </Box>
              ) : (
                <Alert severity="info">
                  No specific troubleshooting guides found for this anomaly type.
                  Please consult equipment documentation or contact technical support.
                </Alert>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setGuideDialog(false)}>
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* Update Status Dialog */}
      <Dialog
        open={updateDialog}
        onClose={() => setUpdateDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Update Anomaly Status</DialogTitle>
        <DialogContent>
          {selectedAnomaly && (
            <Box>
              <Typography variant="body2" paragraph>
                {selectedAnomaly.description}
              </Typography>
              
              <Box mb={2}>
                <Typography variant="subtitle2" gutterBottom>
                  New Status:
                </Typography>
                <Box display="flex" gap={1}>
                  <Button
                    variant={newStatus === 'investigating' ? 'contained' : 'outlined'}
                    onClick={() => setNewStatus('investigating')}
                    size="small"
                  >
                    Investigating
                  </Button>
                  <Button
                    variant={newStatus === 'resolved' ? 'contained' : 'outlined'}
                    onClick={() => setNewStatus('resolved')}
                    size="small"
                    color="success"
                  >
                    Resolved
                  </Button>
                  <Button
                    variant={newStatus === 'false_positive' ? 'contained' : 'outlined'}
                    onClick={() => setNewStatus('false_positive')}
                    size="small"
                    color="info"
                  >
                    False Positive
                  </Button>
                </Box>
              </Box>

              <TextField
                fullWidth
                multiline
                rows={3}
                label="Notes"
                value={updateNotes}
                onChange={(e) => setUpdateNotes(e.target.value)}
                placeholder="Add notes about the status update..."
              />
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUpdateDialog(false)}>
            Cancel
          </Button>
          <Button onClick={confirmStatusUpdate} variant="contained">
            Update Status
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default EquipmentAnomalyDetector;