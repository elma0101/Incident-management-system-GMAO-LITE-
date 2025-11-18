// Work Order Management Test Demo Component
// This component demonstrates all work order features with mock data

import React, { useState } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  Button,
  Chip,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  Alert,
  Tabs,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  LinearProgress
} from '@mui/material';
import {
  PlayArrow,
  Pause,
  Stop,
  Assignment,
  Schedule,
  Inventory,
  Create,
  CheckCircle,
  Warning,
  TrendingUp,
  Person,
  Build,
  LocationOn
} from '@mui/icons-material';

import mockData, { 
  mockWorkOrders, 
  mockTechnicians, 
  mockTimeSessions,
  mockTechnicianPerformance 
} from '../../data/workOrderMockData';
import { testScenarios, WorkOrderTestState } from '../../utils/workOrderTestUtils';
import { WorkOrderStatus, Priority } from '../../types';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

const TabPanel: React.FC<TabPanelProps> = ({ children, value, index }) => (
  <div hidden={value !== index}>
    {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
  </div>
);

const WorkOrderTestDemo: React.FC = () => {
  const [activeTab, setActiveTab] = useState(0);
  const [testState] = useState(new WorkOrderTestState());
  const [selectedWorkOrder, setSelectedWorkOrder] = useState(mockWorkOrders[0]);
  const [activeSession, setActiveSession] = useState(mockTimeSessions.find(s => s.isActive));

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  const getStatusColor = (status: WorkOrderStatus) => {
    switch (status) {
      case WorkOrderStatus.ASSIGNED: return 'info';
      case WorkOrderStatus.IN_PROGRESS: return 'warning';
      case WorkOrderStatus.PAUSED: return 'secondary';
      case WorkOrderStatus.COMPLETED: return 'success';
      case WorkOrderStatus.VERIFIED: return 'success';
      default: return 'default';
    }
  };

  const getPriorityColor = (priority: Priority) => {
    switch (priority) {
      case Priority.URGENT: return 'error';
      case Priority.HIGH: return 'warning';
      case Priority.STANDARD: return 'default';
      default: return 'default';
    }
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  return (
    <Box sx={{ width: '100%', p: 3 }}>
      <Typography variant="h4" gutterBottom>
        Work Order Management - Test Demo
      </Typography>
      
      <Alert severity="info" sx={{ mb: 3 }}>
        This demo showcases all work order management features using comprehensive mock data. 
        Use the tabs below to explore different aspects of the system.
      </Alert>

      <Tabs value={activeTab} onChange={handleTabChange} sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tab label="Work Orders Overview" />
        <Tab label="Time Tracking" />
        <Tab label="Material Consumption" />
        <Tab label="Digital Signatures" />
        <Tab label="Performance Analytics" />
        <Tab label="Test Scenarios" />
      </Tabs>

      {/* Tab 1: Work Orders Overview */}
      <TabPanel value={activeTab} index={0}>
        <Grid container spacing={3}>
          <Grid item xs={12} md={8}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Active Work Orders
                </Typography>
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>ID</TableCell>
                        <TableCell>Title</TableCell>
                        <TableCell>Technician</TableCell>
                        <TableCell>Status</TableCell>
                        <TableCell>Priority</TableCell>
                        <TableCell>Progress</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {mockWorkOrders.map((wo) => {
                        const technician = mockTechnicians.find(t => t.id === wo.technicianId);
                        const progress = wo.actualDuration 
                          ? (wo.actualDuration / wo.estimatedDuration) * 100 
                          : wo.status === WorkOrderStatus.IN_PROGRESS ? 50 : 0;
                        
                        return (
                          <TableRow 
                            key={wo.id} 
                            hover 
                            onClick={() => setSelectedWorkOrder(wo)}
                            sx={{ cursor: 'pointer' }}
                          >
                            <TableCell>{wo.id}</TableCell>
                            <TableCell>{wo.title}</TableCell>
                            <TableCell>{technician?.name}</TableCell>
                            <TableCell>
                              <Chip 
                                label={wo.status} 
                                color={getStatusColor(wo.status) as any}
                                size="small"
                              />
                            </TableCell>
                            <TableCell>
                              <Chip 
                                label={wo.priority} 
                                color={getPriorityColor(wo.priority) as any}
                                size="small"
                              />
                            </TableCell>
                            <TableCell>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <LinearProgress 
                                  variant="determinate" 
                                  value={Math.min(progress, 100)} 
                                  sx={{ width: 60 }}
                                />
                                <Typography variant="caption">
                                  {Math.round(progress)}%
                                </Typography>
                              </Box>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </TableContainer>
              </CardContent>
            </Card>
          </Grid>
          
          <Grid item xs={12} md={4}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Selected Work Order Details
                </Typography>
                <List dense>
                  <ListItem>
                    <ListItemIcon><Assignment /></ListItemIcon>
                    <ListItemText 
                      primary="Title" 
                      secondary={selectedWorkOrder.title}
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemIcon><Person /></ListItemIcon>
                    <ListItemText 
                      primary="Technician" 
                      secondary={mockTechnicians.find(t => t.id === selectedWorkOrder.technicianId)?.name}
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemIcon><LocationOn /></ListItemIcon>
                    <ListItemText 
                      primary="Location" 
                      secondary={selectedWorkOrder.location}
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemIcon><Build /></ListItemIcon>
                    <ListItemText 
                      primary="Equipment" 
                      secondary={selectedWorkOrder.equipment}
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemIcon><Schedule /></ListItemIcon>
                    <ListItemText 
                      primary="Estimated Duration" 
                      secondary={formatDuration(selectedWorkOrder.estimatedDuration)}
                    />
                  </ListItem>
                </List>
                
                <Divider sx={{ my: 2 }} />
                
                <Typography variant="subtitle2" gutterBottom>
                  Work Notes ({selectedWorkOrder.notes?.length || 0})
                </Typography>
                {selectedWorkOrder.notes?.map((note, index) => (
                  <Alert key={index} severity="info" sx={{ mb: 1 }}>
                    <Typography variant="caption" display="block">
                      {note.createdAt.toLocaleString()} - {note.type}
                    </Typography>
                    {note.content}
                  </Alert>
                ))}
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </TabPanel>

      {/* Tab 2: Time Tracking */}
      <TabPanel value={activeTab} index={1}>
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Active Time Sessions
                </Typography>
                {activeSession ? (
                  <Box>
                    <Alert severity="warning" sx={{ mb: 2 }}>
                      <Typography variant="subtitle2">
                        Session Active: {activeSession.id}
                      </Typography>
                      <Typography variant="body2">
                        Work Order: {activeSession.workOrderId}
                      </Typography>
                      <Typography variant="body2">
                        Started: {activeSession.startTime.toLocaleString()}
                      </Typography>
                      <Typography variant="body2">
                        Duration: {formatDuration(activeSession.totalDuration)}
                      </Typography>
                    </Alert>
                    
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <Button variant="contained" color="warning" startIcon={<Pause />}>
                        Pause Session
                      </Button>
                      <Button variant="contained" color="error" startIcon={<Stop />}>
                        End Session
                      </Button>
                    </Box>
                  </Box>
                ) : (
                  <Box>
                    <Alert severity="info" sx={{ mb: 2 }}>
                      No active time sessions
                    </Alert>
                    <Button variant="contained" color="success" startIcon={<PlayArrow />}>
                      Start New Session
                    </Button>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>
          
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Recent Time Sessions
                </Typography>
                <List>
                  {mockTimeSessions.slice(0, 5).map((session) => (
                    <ListItem key={session.id}>
                      <ListItemText
                        primary={`Work Order: ${session.workOrderId}`}
                        secondary={
                          <Box>
                            <Typography variant="caption" display="block">
                              {session.startTime.toLocaleString()} - {session.endTime?.toLocaleString() || 'Active'}
                            </Typography>
                            <Typography variant="caption">
                              Duration: {formatDuration(session.totalDuration)}
                              {session.pausedTime > 0 && ` (${session.pausedTime}m paused)`}
                            </Typography>
                          </Box>
                        }
                      />
                      <Chip 
                        label={session.isActive ? 'Active' : 'Completed'} 
                        color={session.isActive ? 'warning' : 'success'}
                        size="small"
                      />
                    </ListItem>
                  ))}
                </List>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </TabPanel>

      {/* Tab 3: Material Consumption */}
      <TabPanel value={activeTab} index={2}>
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Available Materials
                </Typography>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Material</TableCell>
                        <TableCell>Stock</TableCell>
                        <TableCell>Unit Cost</TableCell>
                        <TableCell>Status</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {mockData.inventoryItems.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell>{item.name}</TableCell>
                          <TableCell>
                            {item.currentStock} {item.unit}
                            {item.currentStock <= item.minStock && (
                              <Warning color="warning" sx={{ ml: 1, fontSize: 16 }} />
                            )}
                          </TableCell>
                          <TableCell>${item.unitCost}</TableCell>
                          <TableCell>
                            <Chip 
                              label={item.currentStock > item.minStock ? 'Available' : 'Low Stock'}
                              color={item.currentStock > item.minStock ? 'success' : 'warning'}
                              size="small"
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </CardContent>
            </Card>
          </Grid>
          
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Recent Material Consumption
                </Typography>
                <List>
                  {mockData.materialConsumption.map((consumption) => (
                    <ListItem key={consumption.id}>
                      <ListItemIcon><Inventory /></ListItemIcon>
                      <ListItemText
                        primary={consumption.materialName}
                        secondary={
                          <Box>
                            <Typography variant="caption" display="block">
                              Quantity: {consumption.quantityUsed} {consumption.unit}
                            </Typography>
                            <Typography variant="caption" display="block">
                              Cost: ${consumption.cost}
                            </Typography>
                            <Typography variant="caption">
                              {consumption.consumedAt.toLocaleString()}
                            </Typography>
                          </Box>
                        }
                      />
                    </ListItem>
                  ))}
                </List>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </TabPanel>

      {/* Tab 4: Digital Signatures */}
      <TabPanel value={activeTab} index={3}>
        <Grid container spacing={3}>
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Digital Signatures
                </Typography>
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>Work Order</TableCell>
                        <TableCell>Signature Type</TableCell>
                        <TableCell>Signer</TableCell>
                        <TableCell>Timestamp</TableCell>
                        <TableCell>Device</TableCell>
                        <TableCell>Status</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {mockData.digitalSignatures.map((signature) => (
                        <TableRow key={signature.id}>
                          <TableCell>{signature.workOrderId}</TableCell>
                          <TableCell>
                            <Chip 
                              label={signature.signatureType.replace('_', ' ')} 
                              size="small"
                            />
                          </TableCell>
                          <TableCell>{signature.signerName}</TableCell>
                          <TableCell>{signature.timestamp.toLocaleString()}</TableCell>
                          <TableCell>{signature.deviceInfo}</TableCell>
                          <TableCell>
                            <Chip label="Verified" color="success" size="small" />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </TabPanel>

      {/* Tab 5: Performance Analytics */}
      <TabPanel value={activeTab} index={4}>
        <Grid container spacing={3}>
          {mockTechnicianPerformance.map((perf) => (
            <Grid item xs={12} md={6} key={perf.technicianId}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    {perf.technicianName} Performance
                  </Typography>
                  
                  <Grid container spacing={2}>
                    <Grid item xs={6}>
                      <Box textAlign="center">
                        <Typography variant="h4" color="primary">
                          {perf.totalCompleted}
                        </Typography>
                        <Typography variant="caption">
                          Completed Tasks
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6}>
                      <Box textAlign="center">
                        <Typography variant="h4" color="success.main">
                          {perf.efficiency}%
                        </Typography>
                        <Typography variant="caption">
                          Efficiency
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6}>
                      <Box textAlign="center">
                        <Typography variant="h4" color="warning.main">
                          {perf.averageQualityRating}
                        </Typography>
                        <Typography variant="caption">
                          Quality Rating
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6}>
                      <Box textAlign="center">
                        <Typography variant="h4" color="info.main">
                          {formatDuration(perf.averageCompletionTime)}
                        </Typography>
                        <Typography variant="caption">
                          Avg. Time
                        </Typography>
                      </Box>
                    </Grid>
                  </Grid>
                  
                  <Divider sx={{ my: 2 }} />
                  
                  <List dense>
                    <ListItem>
                      <ListItemText 
                        primary="Material Accuracy" 
                        secondary={`${perf.materialAccuracy}%`}
                      />
                    </ListItem>
                    <ListItem>
                      <ListItemText 
                        primary="Rework Count" 
                        secondary={perf.reworkCount}
                      />
                    </ListItem>
                    <ListItem>
                      <ListItemText 
                        primary="Customer Satisfaction" 
                        secondary={`${perf.customerSatisfactionScore}/5.0`}
                      />
                    </ListItem>
                  </List>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </TabPanel>

      {/* Tab 6: Test Scenarios */}
      <TabPanel value={activeTab} index={5}>
        <Grid container spacing={3}>
          {Object.entries(testScenarios).map(([key, scenario]) => (
            <Grid item xs={12} md={6} key={key}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" paragraph>
                    {scenario.description}
                  </Typography>
                  
                  <Button variant="outlined" fullWidth>
                    Run Test Scenario
                  </Button>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </TabPanel>
    </Box>
  );
};

export default WorkOrderTestDemo;