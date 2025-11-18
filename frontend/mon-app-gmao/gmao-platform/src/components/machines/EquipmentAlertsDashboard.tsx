import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Tabs,
  Tab,
  Badge,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  Chip,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider
} from '@mui/material';
import {
  Warning as WarningIcon,
  Error as ErrorIcon,
  Info as InfoIcon,
  Build as BuildIcon,
  Timeline as TimelineIcon,
  Assignment as AssignmentIcon,
  Refresh as RefreshIcon,
  Dashboard as DashboardIcon
} from '@mui/icons-material';
import { MachineProps, EquipmentAlert, EquipmentAnomaly } from '../../types';
import { equipmentAlertService } from '../../services/equipmentAlertService';
import EquipmentAlertList from './EquipmentAlertList';
import EquipmentAnomalyDetector from './EquipmentAnomalyDetector';
import EquipmentPerformanceMonitor from './EquipmentPerformanceMonitor';

interface EquipmentAlertsDashboardProps {
  equipment?: MachineProps;
  allEquipment?: MachineProps[];
  onAlertAction?: (alert: EquipmentAlert, action: string) => void;
}

interface AlertStatistics {
  total: number;
  critical: number;
  error: number;
  warning: number;
  info: number;
  acknowledged: number;
  resolved: number;
}

const EquipmentAlertsDashboard: React.FC<EquipmentAlertsDashboardProps> = ({
  equipment,
  allEquipment = [],
  onAlertAction
}) => {
  const [activeTab, setActiveTab] = useState(0);
  const [alerts, setAlerts] = useState<EquipmentAlert[]>([]);
  const [anomalies, setAnomalies] = useState<EquipmentAnomaly[]>([]);
  const [statistics, setStatistics] = useState<AlertStatistics>({
    total: 0,
    critical: 0,
    error: 0,
    warning: 0,
    info: 0,
    acknowledged: 0,
    resolved: 0
  });
  const [summaryDialog, setSummaryDialog] = useState(false);

  useEffect(() => {
    loadData();
    
    // Set up periodic refresh
    const interval = setInterval(loadData, 60000); // Refresh every minute
    return () => clearInterval(interval);
  }, [equipment?.id, allEquipment]);

  const loadData = () => {
    loadAlerts();
    loadAnomalies();
    calculateStatistics();
  };

  const loadAlerts = () => {
    let alertList: EquipmentAlert[];
    
    if (equipment) {
      alertList = equipmentAlertService.getEquipmentAlerts(equipment.id);
    } else {
      alertList = equipmentAlertService.getActiveAlerts();
    }
    
    setAlerts(alertList);
  };

  const loadAnomalies = () => {
    let anomalyList: EquipmentAnomaly[];
    
    if (equipment) {
      anomalyList = equipmentAlertService.getEquipmentAnomalies(equipment.id);
    } else {
      anomalyList = equipmentAlertService.getActiveAnomalies();
    }
    
    setAnomalies(anomalyList);
  };

  const calculateStatistics = () => {
    const stats = equipment 
      ? equipmentAlertService.getAlertStatistics(equipment.id)
      : equipmentAlertService.getAlertStatistics();

    setStatistics({
      total: stats.total,
      critical: stats.bySeverity.critical || 0,
      error: stats.bySeverity.error || 0,
      warning: stats.bySeverity.warning || 0,
      info: stats.bySeverity.info || 0,
      acknowledged: stats.active,
      resolved: stats.resolved
    });
  };

  const generateAllAlerts = () => {
    if (equipment) {
      // Generate alerts for single equipment
      const newAlerts = equipmentAlertService.generateAllAlerts([equipment]);
      if (newAlerts.length > 0) {
        loadData();
      }
    } else if (allEquipment.length > 0) {
      // Generate alerts for all equipment
      const newAlerts = equipmentAlertService.generateAllAlerts(allEquipment);
      if (newAlerts.length > 0) {
        loadData();
      }
    }
  };

  const handlePerformanceAlert = (alert: EquipmentAlert) => {
    loadData();
    if (onAlertAction) {
      onAlertAction(alert, 'generated');
    }
  };

  const handleAnomalyUpdate = (updatedAnomalies: EquipmentAnomaly[]) => {
    setAnomalies(updatedAnomalies);
  };

  const getCriticalAlertsCount = () => {
    return alerts.filter(alert => 
      !alert.resolved && (alert.severity === 'critical' || alert.severity === 'error')
    ).length;
  };

  const getActiveAnomaliesCount = () => {
    return anomalies.filter(anomaly => anomaly.status === 'active').length;
  };

  const tabLabels = [
    { 
      label: 'Alerts', 
      count: alerts.filter(a => !a.resolved).length,
      icon: <WarningIcon />
    },
    { 
      label: 'Anomalies', 
      count: getActiveAnomaliesCount(),
      icon: <ErrorIcon />
    },
    { 
      label: 'Performance', 
      count: 0,
      icon: <TimelineIcon />
    },
    { 
      label: 'Summary', 
      count: 0,
      icon: <DashboardIcon />
    }
  ];

  return (
    <Box>
      {/* Header */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h5">
          {equipment ? `${equipment.name} - Alert Management` : 'Equipment Alert Dashboard'}
        </Typography>
        <Box display="flex" gap={1}>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={loadData}
          >
            Refresh
          </Button>
          <Button
            variant="contained"
            startIcon={<BuildIcon />}
            onClick={generateAllAlerts}
          >
            Generate Alerts
          </Button>
        </Box>
      </Box>

      {/* Quick Statistics */}
      <Grid container spacing={2} mb={3}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="center">
                <Box>
                  <Typography variant="h4" color="error">
                    {getCriticalAlertsCount()}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Critical Alerts
                  </Typography>
                </Box>
                <ErrorIcon color="error" fontSize="large" />
              </Box>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="center">
                <Box>
                  <Typography variant="h4" color="warning.main">
                    {getActiveAnomaliesCount()}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Active Anomalies
                  </Typography>
                </Box>
                <WarningIcon color="warning" fontSize="large" />
              </Box>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="center">
                <Box>
                  <Typography variant="h4" color="primary">
                    {statistics.total}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Alerts
                  </Typography>
                </Box>
                <InfoIcon color="primary" fontSize="large" />
              </Box>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="center">
                <Box>
                  <Typography variant="h4" color="success.main">
                    {statistics.resolved}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Resolved
                  </Typography>
                </Box>
                <BuildIcon color="success" fontSize="large" />
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Critical Alerts Banner */}
      {getCriticalAlertsCount() > 0 && (
        <Alert severity="error" sx={{ mb: 2 }}>
          <Typography variant="subtitle2">
            {getCriticalAlertsCount()} critical alert(s) require immediate attention!
          </Typography>
        </Alert>
      )}

      {/* Main Content Tabs */}
      <Card>
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs value={activeTab} onChange={(_, newValue) => setActiveTab(newValue)}>
            {tabLabels.map((tab, index) => (
              <Tab
                key={index}
                label={
                  <Box display="flex" alignItems="center" gap={1}>
                    {tab.icon}
                    {tab.label}
                    {tab.count > 0 && (
                      <Badge badgeContent={tab.count} color="error" />
                    )}
                  </Box>
                }
              />
            ))}
          </Tabs>
        </Box>

        <CardContent>
          {/* Alerts Tab */}
          {activeTab === 0 && (
            <EquipmentAlertList
              equipmentId={equipment?.id}
              showResolved={false}
              onAlertClick={(alert) => {
                if (onAlertAction) {
                  onAlertAction(alert, 'clicked');
                }
              }}
            />
          )}

          {/* Anomalies Tab */}
          {activeTab === 1 && equipment && (
            <EquipmentAnomalyDetector
              equipment={equipment}
              onAnomalyUpdate={handleAnomalyUpdate}
            />
          )}

          {/* Performance Tab */}
          {activeTab === 2 && equipment && (
            <EquipmentPerformanceMonitor
              equipment={equipment}
              onPerformanceAlert={handlePerformanceAlert}
            />
          )}

          {/* Summary Tab */}
          {activeTab === 3 && (
            <Box>
              <Typography variant="h6" gutterBottom>
                Alert Summary
              </Typography>
              
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <Card variant="outlined">
                    <CardContent>
                      <Typography variant="subtitle2" gutterBottom>
                        Alert Distribution by Severity
                      </Typography>
                      <List dense>
                        <ListItem>
                          <ListItemIcon>
                            <ErrorIcon color="error" />
                          </ListItemIcon>
                          <ListItemText
                            primary={`Critical: ${statistics.critical}`}
                            secondary="Requires immediate action"
                          />
                        </ListItem>
                        <ListItem>
                          <ListItemIcon>
                            <ErrorIcon color="warning" />
                          </ListItemIcon>
                          <ListItemText
                            primary={`Error: ${statistics.error}`}
                            secondary="Needs attention soon"
                          />
                        </ListItem>
                        <ListItem>
                          <ListItemIcon>
                            <WarningIcon color="warning" />
                          </ListItemIcon>
                          <ListItemText
                            primary={`Warning: ${statistics.warning}`}
                            secondary="Monitor closely"
                          />
                        </ListItem>
                        <ListItem>
                          <ListItemIcon>
                            <InfoIcon color="info" />
                          </ListItemIcon>
                          <ListItemText
                            primary={`Info: ${statistics.info}`}
                            secondary="For information only"
                          />
                        </ListItem>
                      </List>
                    </CardContent>
                  </Card>
                </Grid>
                
                <Grid item xs={12} md={6}>
                  <Card variant="outlined">
                    <CardContent>
                      <Typography variant="subtitle2" gutterBottom>
                        Alert Status Overview
                      </Typography>
                      <List dense>
                        <ListItem>
                          <ListItemText
                            primary={`Total Alerts: ${statistics.total}`}
                            secondary="All alerts in the system"
                          />
                        </ListItem>
                        <Divider />
                        <ListItem>
                          <ListItemText
                            primary={`Active: ${statistics.total - statistics.resolved}`}
                            secondary="Unresolved alerts"
                          />
                        </ListItem>
                        <ListItem>
                          <ListItemText
                            primary={`Acknowledged: ${statistics.acknowledged}`}
                            secondary="Alerts that have been seen"
                          />
                        </ListItem>
                        <ListItem>
                          <ListItemText
                            primary={`Resolved: ${statistics.resolved}`}
                            secondary="Completed alerts"
                          />
                        </ListItem>
                      </List>
                    </CardContent>
                  </Card>
                </Grid>
              </Grid>

              {/* Recent Activity */}
              <Box mt={3}>
                <Typography variant="subtitle2" gutterBottom>
                  Recent Alert Activity
                </Typography>
                <EquipmentAlertList
                  equipmentId={equipment?.id}
                  showResolved={true}
                  maxItems={5}
                />
              </Box>
            </Box>
          )}

          {/* No Equipment Selected Message */}
          {(activeTab === 1 || activeTab === 2) && !equipment && (
            <Alert severity="info">
              <Typography variant="body2">
                Please select specific equipment to view {activeTab === 1 ? 'anomaly detection' : 'performance monitoring'} features.
              </Typography>
            </Alert>
          )}
        </CardContent>
      </Card>
    </Box>
  );
};

export default EquipmentAlertsDashboard;