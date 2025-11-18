/**
 * MaintenanceScheduler Demo Component
 * 
 * Demonstrates the MaintenanceScheduler service functionality
 * Shows scheduling, overdue detection, and task generation
 */

import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Grid,
  Chip,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  LinearProgress,
  Divider
} from '@mui/material';
import {
  ExpandMore as ExpandMoreIcon,
  Schedule as ScheduleIcon,
  Warning as WarningIcon,
  CheckCircle as CheckCircleIcon,
  Build as BuildIcon,
  Assignment as AssignmentIcon
} from '@mui/icons-material';
import {
  MaintenanceScheduler,
  MaintenanceSchedulerIntegration,
  MaintenanceScheduleResult,
  OverdueMaintenanceCheck
} from '../maintenanceScheduler';
import { maintenanceSchedulerIntegration } from '../maintenanceSchedulerIntegration';
import {
  MachineProps,
  ScheduledMaintenance,
  EquipmentAlert,
  Priority,
  EquipmentStatus,
  EquipmentCriticality,
  MaintenanceIntervalUnit,
  MaintenanceType,
  AlertSeverity
} from '../../types';

// Mock equipment data for demonstration
const mockEquipment: MachineProps[] = [
  {
    id: 'eq-001',
    name: 'Production Line A - Conveyor',
    code: 'PLA-CONV-001',
    type: 'Conveyor System',
    location: 'Production Floor A',
    status: EquipmentStatus.OPERATIONAL,
    priority: Priority.HIGH,
    manufacturer: 'ConveyorTech',
    model: 'CT-2000',
    serialNumber: 'CT2000-001',
    installationDate: new Date('2023-01-15'),
    lastMaintenance: new Date('2024-01-15'),
    nextMaintenance: new Date('2024-02-14'), // Due soon
    maintenanceInterval: 30,
    maintenanceIntervalUnit: MaintenanceIntervalUnit.DAYS,
    maintenanceType: MaintenanceType.CALENDAR,
    criticality: EquipmentCriticality.HIGH,
    downtime: 2,
    maintenanceTasks: 5
  },
  {
    id: 'eq-002',
    name: 'Hydraulic Press #3',
    code: 'HP-003',
    type: 'Hydraulic Press',
    location: 'Manufacturing Bay B',
    status: EquipmentStatus.OPERATIONAL,
    priority: Priority.URGENT,
    manufacturer: 'HydroPress Inc',
    model: 'HP-5000',
    serialNumber: 'HP5000-003',
    installationDate: new Date('2022-06-01'),
    lastMaintenance: new Date('2023-12-01'),
    nextMaintenance: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000), // 10 days overdue
    maintenanceInterval: 60,
    maintenanceIntervalUnit: MaintenanceIntervalUnit.DAYS,
    maintenanceType: MaintenanceType.CALENDAR,
    criticality: EquipmentCriticality.CRITICAL,
    downtime: 8,
    maintenanceTasks: 12
  },
  {
    id: 'eq-003',
    name: 'CNC Machine Center',
    code: 'CNC-MC-001',
    type: 'CNC Machine',
    location: 'Precision Workshop',
    status: EquipmentStatus.OPERATIONAL,
    priority: Priority.STANDARD,
    manufacturer: 'PrecisionCorp',
    model: 'PC-CNC-X1',
    serialNumber: 'PCCNC-X1-001',
    installationDate: new Date('2023-03-01'),
    lastMaintenance: new Date('2024-01-01'),
    nextMaintenance: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000), // 15 days from now
    maintenanceInterval: 500,
    maintenanceIntervalUnit: MaintenanceIntervalUnit.HOURS,
    maintenanceType: MaintenanceType.USAGE,
    criticality: EquipmentCriticality.MEDIUM,
    downtime: 1,
    maintenanceTasks: 3
  },
  {
    id: 'eq-004',
    name: 'Air Compressor Unit',
    code: 'ACU-001',
    type: 'Air Compressor',
    location: 'Utility Room',
    status: EquipmentStatus.OPERATIONAL,
    priority: Priority.STANDARD,
    manufacturer: 'AirTech',
    model: 'AT-COMP-200',
    serialNumber: 'ATCOMP200-001',
    installationDate: new Date('2023-05-01'),
    lastMaintenance: new Date('2024-01-10'),
    nextMaintenance: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000), // 20 days from now
    maintenanceInterval: 45,
    maintenanceIntervalUnit: MaintenanceIntervalUnit.DAYS,
    maintenanceType: MaintenanceType.CALENDAR,
    criticality: EquipmentCriticality.LOW,
    downtime: 0,
    maintenanceTasks: 2
  }
];

export const MaintenanceSchedulerDemo: React.FC = () => {
  const [scheduler] = useState(() => new MaintenanceScheduler());
  const [integration] = useState(() => maintenanceSchedulerIntegration);
  const [scheduleResults, setScheduleResults] = useState<MaintenanceScheduleResult[]>([]);
  const [overdueChecks, setOverdueChecks] = useState<OverdueMaintenanceCheck[]>([]);
  const [alerts, setAlerts] = useState<EquipmentAlert[]>([]);
  const [scheduledMaintenance, setScheduledMaintenance] = useState<ScheduledMaintenance[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeDemo, setActiveDemo] = useState<string>('');

  // Demo functions
  const runSchedulingDemo = async () => {
    setLoading(true);
    setActiveDemo('scheduling');
    
    try {
      // Schedule maintenance for all equipment
      const results = await scheduler.scheduleMaintenanceForEquipment(mockEquipment);
      setScheduleResults(results);
      
      // Extract successful scheduled maintenance
      const successful = results
        .filter(r => r.success && r.scheduledMaintenance)
        .map(r => r.scheduledMaintenance!);
      setScheduledMaintenance(successful);
      
    } catch (error) {
      console.error('Scheduling demo failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const runOverdueDetectionDemo = async () => {
    setLoading(true);
    setActiveDemo('overdue');
    
    try {
      // Check for overdue maintenance
      const overdue = scheduler.checkOverdueMaintenance(mockEquipment);
      setOverdueChecks(overdue);
      
      // Generate alerts for overdue equipment
      const generatedAlerts = scheduler.generateMaintenanceAlerts(overdue);
      setAlerts(generatedAlerts);
      
    } catch (error) {
      console.error('Overdue detection demo failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const runIntegrationDemo = async () => {
    setLoading(true);
    setActiveDemo('integration');
    
    try {
      // Get overdue maintenance summary
      const summary = await integration.getOverdueMaintenanceSummary();
      console.log('Overdue Summary:', summary);
      
      // This would normally create tasks in the system
      // For demo purposes, we'll just show the scheduling results
      await runSchedulingDemo();
      
    } catch (error) {
      console.error('Integration demo failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const getPriorityColor = (priority: Priority) => {
    switch (priority) {
      case Priority.URGENT: return 'error';
      case Priority.HIGH: return 'warning';
      default: return 'primary';
    }
  };

  const getSeverityColor = (severity: AlertSeverity) => {
    switch (severity) {
      case AlertSeverity.CRITICAL: return 'error';
      case AlertSeverity.ERROR: return 'error';
      case AlertSeverity.WARNING: return 'warning';
      default: return 'info';
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        MaintenanceScheduler Service Demo
      </Typography>
      
      <Typography variant="body1" paragraph>
        This demo showcases the MaintenanceScheduler service functionality including:
        automatic preventive maintenance scheduling, overdue maintenance detection,
        and integration with the task management system.
      </Typography>

      {/* Demo Controls */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item>
          <Button
            variant="contained"
            startIcon={<ScheduleIcon />}
            onClick={runSchedulingDemo}
            disabled={loading}
          >
            Run Scheduling Demo
          </Button>
        </Grid>
        <Grid item>
          <Button
            variant="contained"
            startIcon={<WarningIcon />}
            onClick={runOverdueDetectionDemo}
            disabled={loading}
          >
            Run Overdue Detection
          </Button>
        </Grid>
        <Grid item>
          <Button
            variant="contained"
            startIcon={<AssignmentIcon />}
            onClick={runIntegrationDemo}
            disabled={loading}
          >
            Run Integration Demo
          </Button>
        </Grid>
      </Grid>

      {loading && (
        <Box sx={{ mb: 2 }}>
          <LinearProgress />
          <Typography variant="body2" sx={{ mt: 1 }}>
            Running {activeDemo} demo...
          </Typography>
        </Box>
      )}

      {/* Equipment Overview */}
      <Accordion defaultExpanded>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography variant="h6">Equipment Overview</Typography>
        </AccordionSummary>
        <AccordionDetails>
          <TableContainer component={Paper}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Equipment</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Location</TableCell>
                  <TableCell>Criticality</TableCell>
                  <TableCell>Last Maintenance</TableCell>
                  <TableCell>Next Maintenance</TableCell>
                  <TableCell>Interval</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {mockEquipment.map((equipment) => {
                  const isOverdue = equipment.nextMaintenance && 
                    new Date(equipment.nextMaintenance) <= new Date();
                  const isDueSoon = equipment.nextMaintenance && 
                    new Date(equipment.nextMaintenance) <= new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
                  
                  return (
                    <TableRow key={equipment.id}>
                      <TableCell>
                        <Typography variant="body2" fontWeight="bold">
                          {equipment.name}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          {equipment.code}
                        </Typography>
                      </TableCell>
                      <TableCell>{equipment.type}</TableCell>
                      <TableCell>{equipment.location}</TableCell>
                      <TableCell>
                        <Chip 
                          label={equipment.criticality} 
                          size="small"
                          color={equipment.criticality === 'critical' ? 'error' : 
                                 equipment.criticality === 'high' ? 'warning' : 'default'}
                        />
                      </TableCell>
                      <TableCell>
                        {equipment.lastMaintenance?.toLocaleDateString() || 'Never'}
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          {equipment.nextMaintenance?.toLocaleDateString() || 'Not scheduled'}
                          {isOverdue && <Chip label="OVERDUE" size="small" color="error" />}
                          {!isOverdue && isDueSoon && <Chip label="DUE SOON" size="small" color="warning" />}
                        </Box>
                      </TableCell>
                      <TableCell>
                        {equipment.maintenanceInterval} {equipment.maintenanceIntervalUnit}
                      </TableCell>
                      <TableCell>
                        <Chip 
                          label={equipment.status} 
                          size="small"
                          color={equipment.status === 'operational' ? 'success' : 'default'}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </AccordionDetails>
      </Accordion>

      {/* Scheduling Results */}
      {scheduleResults.length > 0 && (
        <Accordion sx={{ mt: 2 }}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography variant="h6">
              Scheduling Results ({scheduleResults.filter(r => r.success).length} successful, {scheduleResults.filter(r => !r.success).length} failed)
            </Typography>
          </AccordionSummary>
          <AccordionDetails>
            <Grid container spacing={2}>
              {scheduleResults.map((result, index) => (
                <Grid item xs={12} md={6} key={index}>
                  <Card>
                    <CardContent>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                        {result.success ? (
                          <CheckCircleIcon color="success" />
                        ) : (
                          <WarningIcon color="error" />
                        )}
                        <Typography variant="h6">
                          {mockEquipment[index]?.name}
                        </Typography>
                      </Box>
                      
                      {result.success && result.scheduledMaintenance ? (
                        <Box>
                          <Typography variant="body2" gutterBottom>
                            <strong>Scheduled Date:</strong> {result.scheduledMaintenance.scheduledDate.toLocaleDateString()}
                          </Typography>
                          <Typography variant="body2" gutterBottom>
                            <strong>Priority:</strong> 
                            <Chip 
                              label={result.scheduledMaintenance.priority} 
                              size="small" 
                              color={getPriorityColor(result.scheduledMaintenance.priority)}
                              sx={{ ml: 1 }}
                            />
                          </Typography>
                          <Typography variant="body2" gutterBottom>
                            <strong>Duration:</strong> {result.scheduledMaintenance.estimatedDuration} minutes
                          </Typography>
                          <Typography variant="body2" gutterBottom>
                            <strong>Required Skills:</strong> {result.scheduledMaintenance.requiredSkills.join(', ')}
                          </Typography>
                          {result.warnings && result.warnings.length > 0 && (
                            <Alert severity="warning" sx={{ mt: 1 }}>
                              {result.warnings.join(', ')}
                            </Alert>
                          )}
                        </Box>
                      ) : (
                        <Alert severity="error">
                          {result.error}
                        </Alert>
                      )}
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </AccordionDetails>
        </Accordion>
      )}

      {/* Overdue Detection Results */}
      {overdueChecks.length > 0 && (
        <Accordion sx={{ mt: 2 }}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography variant="h6">
              Overdue Maintenance Detection ({overdueChecks.length} equipment overdue)
            </Typography>
          </AccordionSummary>
          <AccordionDetails>
            <TableContainer component={Paper}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Equipment</TableCell>
                    <TableCell>Days Overdue</TableCell>
                    <TableCell>Last Maintenance</TableCell>
                    <TableCell>Due Date</TableCell>
                    <TableCell>Priority</TableCell>
                    <TableCell>Alert Severity</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {overdueChecks.map((check) => (
                    <TableRow key={check.equipmentId}>
                      <TableCell>{check.equipmentName}</TableCell>
                      <TableCell>
                        <Chip 
                          label={`${check.daysOverdue} days`} 
                          size="small" 
                          color="error"
                        />
                      </TableCell>
                      <TableCell>
                        {check.lastMaintenanceDate?.toLocaleDateString() || 'Never'}
                      </TableCell>
                      <TableCell>
                        {check.nextMaintenanceDate?.toLocaleDateString() || 'Not set'}
                      </TableCell>
                      <TableCell>
                        <Chip 
                          label={check.priority} 
                          size="small" 
                          color={getPriorityColor(check.priority)}
                        />
                      </TableCell>
                      <TableCell>
                        <Chip 
                          label={check.alertSeverity} 
                          size="small" 
                          color={getSeverityColor(check.alertSeverity)}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </AccordionDetails>
        </Accordion>
      )}

      {/* Generated Alerts */}
      {alerts.length > 0 && (
        <Accordion sx={{ mt: 2 }}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography variant="h6">
              Generated Maintenance Alerts ({alerts.length} alerts)
            </Typography>
          </AccordionSummary>
          <AccordionDetails>
            <Grid container spacing={2}>
              {alerts.map((alert) => (
                <Grid item xs={12} key={alert.id}>
                  <Alert 
                    severity={getSeverityColor(alert.severity) as any}
                    icon={<BuildIcon />}
                  >
                    <Typography variant="body1" fontWeight="bold">
                      {alert.message}
                    </Typography>
                    <Typography variant="body2">
                      {alert.description}
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      Created: {alert.createdAt.toLocaleString()}
                    </Typography>
                  </Alert>
                </Grid>
              ))}
            </Grid>
          </AccordionDetails>
        </Accordion>
      )}

      {/* Service Features */}
      <Accordion sx={{ mt: 2 }}>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography variant="h6">MaintenanceScheduler Features</Typography>
        </AccordionSummary>
        <AccordionDetails>
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    <ScheduleIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                    Automatic Scheduling
                  </Typography>
                  <Typography variant="body2">
                    • Supports days, hours, and cycles intervals<br/>
                    • Calendar, usage, and condition-based maintenance<br/>
                    • Weekend and holiday skipping<br/>
                    • Lead time configuration<br/>
                    • Priority-based scheduling
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            
            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    <WarningIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                    Overdue Detection
                  </Typography>
                  <Typography variant="body2">
                    • Real-time overdue maintenance detection<br/>
                    • Severity-based alert generation<br/>
                    • Equipment criticality consideration<br/>
                    • Automatic notification creation<br/>
                    • Escalation based on days overdue
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            
            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    <AssignmentIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                    Task Integration
                  </Typography>
                  <Typography variant="body2">
                    • Automatic task creation from schedules<br/>
                    • Work instructions generation<br/>
                    • Required skills and tools identification<br/>
                    • Material requirements calculation<br/>
                    • Safety requirements inclusion
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            
            <Grid item xs={12} md={6}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    <BuildIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                    Maintenance Tracking
                  </Typography>
                  <Typography variant="body2">
                    • Maintenance completion tracking<br/>
                    • Automatic date updates<br/>
                    • Performance metrics calculation<br/>
                    • Maintenance history recording<br/>
                    • Next maintenance scheduling
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </AccordionDetails>
      </Accordion>
    </Box>
  );
};

export default MaintenanceSchedulerDemo;