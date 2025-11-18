import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Chip,
  Button,
  Stack,
  Divider,
  Alert,
  CircularProgress,
  Card,
  CardContent,
  CardMedia,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Tooltip,
  Breadcrumbs,
  Link,
  Tab,
  Tabs,
  Badge
} from '@mui/material';
import {
  ArrowBack,
  Edit,
  QrCode,
  Assignment,
  Warning,
  CheckCircle,
  Error,
  Info,
  Download,
  Visibility,
  Close,
  NavigateNext,
  Build,
  Schedule,
  TrendingUp,
  AttachFile,
  Image as ImageIcon,
  PictureAsPdf,
  Description,
  InsertDriveFile,
  BugReport,
  Help
} from '@mui/icons-material';
import { gmaoApi } from '../api/gmaoApi';
import { useLanguage } from '../contexts/LanguageContext';
import { 
  MachineProps, 
  EquipmentDetailData, 
  MaintenanceRecord, 
  EquipmentAlert, 
  EquipmentFile, 
  TaskProps,
  QRCodeData,
  EquipmentStatus,
  EquipmentCriticality,
  AlertSeverity,
  Priority
} from '../types';
import { formatDate } from '../utils/formatters';
import FilePreview from '../components/common/FilePreview';
import QRCodeModal from '../components/machines/QRCodeModal';
import StatusChip from '../components/common/StatusChip';
import MaintenanceHistory from '../components/machines/MaintenanceHistory';
import EquipmentAuditLog from '../components/machines/EquipmentAuditLog';
import EquipmentPerformanceMetrics from '../components/machines/EquipmentPerformanceMetrics';
import EquipmentPerformanceAlerts from '../components/machines/EquipmentPerformanceAlerts';
import { useEquipmentPerformance } from '../hooks/useEquipmentPerformance';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`equipment-tabpanel-${index}`}
      aria-labelledby={`equipment-tab-${index}`}
      {...other}
    >
      {value === index && (
        <Box sx={{ p: 3 }}>
          {children}
        </Box>
      )}
    </div>
  );
}

const EquipmentDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t } = useLanguage();

  // State management
  const [equipment, setEquipment] = useState<MachineProps | null>(null);
  const [maintenanceHistory, setMaintenanceHistory] = useState<MaintenanceRecord[]>([]);
  const [activeTasks, setActiveTasks] = useState<TaskProps[]>([]);
  const [alerts, setAlerts] = useState<EquipmentAlert[]>([]);
  const [images, setImages] = useState<EquipmentFile[]>([]);
  const [documents, setDocuments] = useState<EquipmentFile[]>([]);
  const [anomalies, setAnomalies] = useState<string[]>([]);
  const [troubleshootingGuide, setTroubleshootingGuide] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Performance metrics hook
  const {
    currentMetrics,
    performanceTrend,
    performanceAlerts,
    loading: performanceLoading,
    error: performanceError,
    refreshMetrics
  } = useEquipmentPerformance(equipment, maintenanceHistory, {
    equipmentId: id || '',
    periodDays: 30,
    trendDays: 90,
    autoRefresh: true,
    refreshInterval: 300000 // 5 minutes
  });
  
  // UI state
  const [selectedTab, setSelectedTab] = useState(0);
  const [imageGalleryOpen, setImageGalleryOpen] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [filePreviewOpen, setFilePreviewOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<EquipmentFile | null>(null);
  const [qrCodeModalOpen, setQrCodeModalOpen] = useState(false);
  const [qrCodeData, setQrCodeData] = useState<QRCodeData | null>(null);

  // Load equipment data function
  const loadEquipmentData = async () => {
    if (!id) return;
    
    try {
      setLoading(true);
      setError(null);

      // Load equipment basic data
      const equipmentData = await gmaoApi.getEquipmentById(id);
      setEquipment(equipmentData);

      // Load additional data (mock for now - these would be real API calls)
      // In a real implementation, these would be separate API endpoints
      setMaintenanceHistory([
        {
          id: '1',
          equipmentId: id,
          date: new Date('2024-01-15'),
          type: 'preventive',
          description: 'Routine maintenance check',
          technician: 'John Smith',
          technicianId: 'tech1',
          duration: 120,
          cost: 250,
          partsUsed: [],
          notes: 'All systems functioning normally',
          status: 'completed',
          completedAt: new Date('2024-01-15')
        },
        {
          id: '2',
          equipmentId: id,
          date: new Date('2024-02-20'),
          type: 'corrective',
          description: 'Belt replacement',
          technician: 'Jane Doe',
          technicianId: 'tech2',
          duration: 180,
          cost: 450,
          partsUsed: [
            {
              materialId: 'belt001',
              materialName: 'Drive Belt',
              quantity: 1,
              unit: 'piece',
              warehouseId: 'wh1',
              warehouseName: 'Main Warehouse'
            }
          ],
          notes: 'Replaced worn drive belt',
          status: 'completed',
          completedAt: new Date('2024-02-20')
        }
      ]);

      setActiveTasks([]);

      setAlerts([
        {
          id: 'alert1',
          equipmentId: id,
          type: 'maintenance_due',
          severity: 'warning',
          message: 'Preventive maintenance due in 5 days',
          description: 'Scheduled maintenance is approaching',
          createdAt: new Date(),
          acknowledged: false,
          dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000)
        }
      ]);

      // Set images and documents from equipment data
      if (equipmentData) {
        setImages(equipmentData.images || []);
        setDocuments(equipmentData.documents || []);
        setAnomalies(equipmentData.anomaliesPossibles || [
          'Unusual vibration during operation',
          'Temperature running higher than normal',
          'Intermittent power fluctuations'
        ]);
        setTroubleshootingGuide(equipmentData.troubleshootingGuide || 
          `Basic Troubleshooting Steps:

1. Check power connections and ensure all cables are secure
2. Inspect for visible damage or wear on external components
3. Verify operating parameters are within normal ranges
4. Listen for unusual sounds during operation
5. Check fluid levels if applicable
6. Review recent maintenance history for patterns

If issues persist:
- Contact maintenance team immediately
- Document all symptoms and conditions
- Do not attempt repairs without proper authorization`
        );
      }

    } catch (err) {
      console.error('Error loading equipment data:', err);
      setError(err && typeof err === 'object' && 'message' in err ? (err as Error).message : 'Failed to load equipment data');
    } finally {
      setLoading(false);
    }
  };

  // Load equipment data on component mount
  useEffect(() => {
    loadEquipmentData();
  }, [id]);

  // Event handlers
  const handleBack = () => {
    navigate('/machines');
  };

  const handleEdit = () => {
    navigate(`/machines/${id}/edit`);
  };

  const handleCreateTask = () => {
    navigate(`/tasks/create?equipment=${id}`);
  };

  const handleGenerateQR = async () => {
    if (!equipment) return;
    
    try {
      const qrData = await gmaoApi.generateQRCode(equipment.id);
      setQrCodeData(qrData);
      setQrCodeModalOpen(true);
    } catch (error) {
      console.error('Error generating QR code:', error);
    }
  };

  const handleImageClick = (index: number) => {
    setSelectedImageIndex(index);
    setImageGalleryOpen(true);
  };

  const handleFileClick = (file: EquipmentFile) => {
    setSelectedFile(file);
    setFilePreviewOpen(true);
  };

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setSelectedTab(newValue);
  };

  // Helper functions
  const getStatusColor = (status: EquipmentStatus) => {
    switch (status) {
      case 'operational': return 'success';
      case 'maintenance': return 'warning';
      case 'breakdown': return 'error';
      case 'standby': return 'info';
      case 'decommissioned': return 'default';
      case 'testing': return 'secondary';
      default: return 'default';
    }
  };

  const getCriticalityColor = (criticality: EquipmentCriticality) => {
    switch (criticality) {
      case 'critical': return 'error';
      case 'high': return 'warning';
      case 'medium': return 'info';
      case 'low': return 'success';
      default: return 'default';
    }
  };

  const getAlertIcon = (severity: AlertSeverity) => {
    switch (severity) {
      case 'critical': return <Error color="error" />;
      case 'error': return <Error color="error" />;
      case 'warning': return <Warning color="warning" />;
      case 'info': return <Info color="info" />;
      default: return <Info />;
    }
  };

  const getFileIcon = (fileType: string) => {
    if (fileType.startsWith('image/')) {
      return <ImageIcon color="primary" />;
    } else if (fileType === 'application/pdf') {
      return <PictureAsPdf color="error" />;
    } else if (fileType.includes('word') || fileType === 'text/plain') {
      return <Description color="info" />;
    }
    return <InsertDriveFile />;
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  if (error || !equipment) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          {error || 'Equipment not found'}
        </Alert>
        <Button onClick={handleBack} startIcon={<ArrowBack />}>
          Back to Machines
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      {/* Breadcrumbs */}
      <Breadcrumbs separator={<NavigateNext fontSize="small" />} sx={{ mb: 2 }}>
        <Link
          component="button"
          variant="body1"
          onClick={handleBack}
          sx={{ textDecoration: 'none' }}
        >
          Machines
        </Link>
        <Typography color="text.primary">{equipment.name}</Typography>
      </Breadcrumbs>

      {/* Equipment Header */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Grid container spacing={3} alignItems="center">
          <Grid item xs={12} md={8}>
            <Stack spacing={2}>
              <Stack direction="row" alignItems="center" spacing={2}>
                <Typography variant="h4" component="h1">
                  {equipment.name}
                </Typography>
                <Chip
                  label={equipment.status}
                  color={getStatusColor(equipment.status)}
                  size="small"
                />
                {equipment.criticality && (
                  <Chip
                    label={equipment.criticality}
                    color={getCriticalityColor(equipment.criticality)}
                    size="small"
                    variant="outlined"
                  />
                )}
              </Stack>
              
              <Typography variant="body1" color="text.secondary">
                {equipment.description || equipment.type}
              </Typography>
              
              <Stack direction="row" spacing={4}>
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Code
                  </Typography>
                  <Typography variant="body2">
                    {equipment.code || equipment.id}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Location
                  </Typography>
                  <Typography variant="body2">
                    {equipment.location}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Type
                  </Typography>
                  <Typography variant="body2">
                    {equipment.type}
                  </Typography>
                </Box>
              </Stack>
            </Stack>
          </Grid>
          
          <Grid item xs={12} md={4}>
            <Stack direction="row" spacing={1} justifyContent="flex-end">
              <Button
                variant="outlined"
                startIcon={<Edit />}
                onClick={handleEdit}
              >
                Edit
              </Button>
              <Button
                variant="outlined"
                startIcon={<Assignment />}
                onClick={handleCreateTask}
              >
                Create Task
              </Button>
              <Button
                variant="outlined"
                startIcon={<QrCode />}
                onClick={handleGenerateQR}
              >
                QR Code
              </Button>
            </Stack>
          </Grid>
        </Grid>

        {/* Alerts */}
        {alerts.length > 0 && (
          <Box sx={{ mt: 3 }}>
            <Stack spacing={1}>
              {alerts.map((alert) => (
                <Alert
                  key={alert.id}
                  severity={alert.severity}
                  icon={getAlertIcon(alert.severity)}
                  action={
                    !alert.acknowledged && (
                      <Button color="inherit" size="small">
                        Acknowledge
                      </Button>
                    )
                  }
                >
                  {alert.message}
                  {alert.description && (
                    <Typography variant="body2" sx={{ mt: 0.5 }}>
                      {alert.description}
                    </Typography>
                  )}
                </Alert>
              ))}
            </Stack>
          </Box>
        )}
      </Paper>

      {/* Tabs */}
      <Paper sx={{ mb: 3 }}>
        <Tabs
          value={selectedTab}
          onChange={handleTabChange}
          aria-label="equipment detail tabs"
        >
          <Tab label="Overview" />
          <Tab 
            label={
              <Badge badgeContent={images.length} color="primary">
                Images
              </Badge>
            } 
          />
          <Tab 
            label={
              <Badge badgeContent={documents.length} color="primary">
                Documents
              </Badge>
            } 
          />
          <Tab 
            label={
              <Badge badgeContent={maintenanceHistory.length} color="primary">
                Maintenance History
              </Badge>
            } 
          />
          <Tab 
            label={
              <Badge badgeContent={performanceAlerts.length} color="error">
                Performance
              </Badge>
            } 
          />
          <Tab 
            label={
              <Badge badgeContent={anomalies.length} color="warning">
                Troubleshooting
              </Badge>
            } 
          />
          <Tab label="Audit Trail" />
        </Tabs>
      </Paper>

      {/* Tab Panels */}
      <TabPanel value={selectedTab} index={0}>
        {/* Technical Specifications */}
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Technical Specifications
                </Typography>
                <Stack spacing={2}>
                  {equipment.manufacturer && (
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Manufacturer
                      </Typography>
                      <Typography variant="body2">
                        {equipment.manufacturer}
                      </Typography>
                    </Box>
                  )}
                  {equipment.model && (
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Model
                      </Typography>
                      <Typography variant="body2">
                        {equipment.model}
                      </Typography>
                    </Box>
                  )}
                  {equipment.serialNumber && (
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Serial Number
                      </Typography>
                      <Typography variant="body2">
                        {equipment.serialNumber}
                      </Typography>
                    </Box>
                  )}
                  {equipment.installationDate && (
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Installation Date
                      </Typography>
                      <Typography variant="body2">
                        {formatDate(equipment.installationDate)}
                      </Typography>
                    </Box>
                  )}
                  {equipment.warrantyExpiry && (
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Warranty Expiry
                      </Typography>
                      <Typography variant="body2">
                        {formatDate(equipment.warrantyExpiry)}
                      </Typography>
                    </Box>
                  )}
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Maintenance Configuration
                </Typography>
                <Stack spacing={2}>
                  {equipment.maintenanceInterval && (
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Maintenance Interval
                      </Typography>
                      <Typography variant="body2">
                        {equipment.maintenanceInterval} {equipment.maintenanceIntervalUnit || 'days'}
                      </Typography>
                    </Box>
                  )}
                  {equipment.lastMaintenance && (
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Last Maintenance
                      </Typography>
                      <Typography variant="body2">
                        {formatDate(equipment.lastMaintenance)}
                      </Typography>
                    </Box>
                  )}
                  {equipment.nextMaintenance && (
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Next Maintenance
                      </Typography>
                      <Typography variant="body2">
                        {formatDate(equipment.nextMaintenance)}
                      </Typography>
                    </Box>
                  )}
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          {/* Performance Metrics */}
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Performance Metrics
                </Typography>
                <Grid container spacing={3}>
                  {equipment.efficiency && (
                    <Grid item xs={6} sm={3}>
                      <Box textAlign="center">
                        <Typography variant="h4" color="primary">
                          {equipment.efficiency}%
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Efficiency
                        </Typography>
                      </Box>
                    </Grid>
                  )}
                  {equipment.availabilityRate && (
                    <Grid item xs={6} sm={3}>
                      <Box textAlign="center">
                        <Typography variant="h4" color="success.main">
                          {equipment.availabilityRate}%
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Availability
                        </Typography>
                      </Box>
                    </Grid>
                  )}
                  {equipment.mtbf && (
                    <Grid item xs={6} sm={3}>
                      <Box textAlign="center">
                        <Typography variant="h4" color="info.main">
                          {equipment.mtbf}h
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          MTBF
                        </Typography>
                      </Box>
                    </Grid>
                  )}
                  {equipment.mttr && (
                    <Grid item xs={6} sm={3}>
                      <Box textAlign="center">
                        <Typography variant="h4" color="warning.main">
                          {equipment.mttr}h
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          MTTR
                        </Typography>
                      </Box>
                    </Grid>
                  )}
                </Grid>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </TabPanel>

      <TabPanel value={selectedTab} index={1}>
        {/* Image Gallery */}
        {images.length > 0 ? (
          <Grid container spacing={2}>
            {images.map((image, index) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={image.id}>
                <Card 
                  sx={{ cursor: 'pointer' }}
                  onClick={() => handleImageClick(index)}
                >
                  <CardMedia
                    component="img"
                    height="200"
                    image={image.preview || image.url}
                    alt={image.name}
                    sx={{ objectFit: 'cover' }}
                  />
                  <CardContent sx={{ p: 1 }}>
                    <Typography variant="caption" noWrap>
                      {image.name}
                    </Typography>
                    {image.isMainImage && (
                      <Chip label="Main" size="small" color="primary" sx={{ ml: 1 }} />
                    )}
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        ) : (
          <Box textAlign="center" py={4}>
            <ImageIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
            <Typography variant="h6" color="text.secondary">
              No images available
            </Typography>
          </Box>
        )}
      </TabPanel>

      <TabPanel value={selectedTab} index={2}>
        {/* Documents */}
        {documents.length > 0 ? (
          <List>
            {documents.map((doc) => (
              <ListItem
                key={doc.id}
                button
                onClick={() => handleFileClick(doc)}
                sx={{ border: 1, borderColor: 'divider', borderRadius: 1, mb: 1 }}
              >
                <ListItemIcon>
                  {getFileIcon(doc.type)}
                </ListItemIcon>
                <ListItemText
                  primary={doc.name}
                  secondary={
                    <React.Fragment>
                      <Typography variant="caption" component="span" sx={{ mr: 1 }}>
                        {(doc.size / 1024 / 1024).toFixed(2)} MB
                      </Typography>
                      {doc.uploadedAt && (
                        <Typography variant="caption" color="text.secondary" component="span">
                          • {formatDate(doc.uploadedAt)}
                        </Typography>
                      )}
                      {doc.category && (
                        <Typography variant="caption" color="text.secondary" component="span" sx={{ ml: 1 }}>
                          • {doc.category}
                        </Typography>
                      )}
                    </React.Fragment>
                  }
                />
                <IconButton edge="end">
                  <Download />
                </IconButton>
              </ListItem>
            ))}
          </List>
        ) : (
          <Box textAlign="center" py={4}>
            <AttachFile sx={{ fontSize: 64, color: 'text.secondary', mb: 2 }} />
            <Typography variant="h6" color="text.secondary">
              No documents available
            </Typography>
          </Box>
        )}
      </TabPanel>

      <TabPanel value={selectedTab} index={3}>
        {/* Maintenance History */}
        <MaintenanceHistory
          equipmentId={id || ''}
          maintenanceRecords={maintenanceHistory}
          loading={loading}
          onRefresh={() => {
            // Refresh maintenance history data
            if (id) {
              loadEquipmentData();
            }
          }}
        />
      </TabPanel>

      <TabPanel value={selectedTab} index={4}>
        {/* Performance Metrics */}
        <Grid container spacing={3}>
          <Grid item xs={12}>
            <EquipmentPerformanceMetrics
              equipment={equipment}
              maintenanceRecords={maintenanceHistory}
              onRefresh={refreshMetrics}
            />
          </Grid>
          
          {performanceAlerts.length > 0 && (
            <Grid item xs={12}>
              <EquipmentPerformanceAlerts
                alerts={performanceAlerts}
                onAcknowledgeAlert={(alertId, notes) => {
                  console.log('Acknowledge alert:', alertId, notes);
                  // In a real implementation, this would call an API
                }}
                onDismissAlert={(alertId) => {
                  console.log('Dismiss alert:', alertId);
                  // In a real implementation, this would call an API
                }}
              />
            </Grid>
          )}
        </Grid>
      </TabPanel>

      <TabPanel value={selectedTab} index={5}>
        {/* Troubleshooting and Anomalies */}
        <Grid container spacing={3}>
          {/* Known Anomalies */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Stack direction="row" alignItems="center" spacing={1} mb={2}>
                  <BugReport color="warning" />
                  <Typography variant="h6">
                    Known Anomalies
                  </Typography>
                </Stack>
                
                {anomalies.length > 0 ? (
                  <List>
                    {anomalies.map((anomaly, index) => (
                      <ListItem key={index} sx={{ px: 0 }}>
                        <ListItemIcon>
                          <Warning color="warning" fontSize="small" />
                        </ListItemIcon>
                        <ListItemText
                          primary={anomaly}
                          primaryTypographyProps={{ variant: 'body2' }}
                        />
                      </ListItem>
                    ))}
                  </List>
                ) : (
                  <Box textAlign="center" py={2}>
                    <CheckCircle sx={{ fontSize: 48, color: 'success.main', mb: 1 }} />
                    <Typography variant="body2" color="text.secondary">
                      No known anomalies reported
                    </Typography>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>

          {/* Troubleshooting Guide */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Stack direction="row" alignItems="center" spacing={1} mb={2}>
                  <Help color="info" />
                  <Typography variant="h6">
                    Troubleshooting Guide
                  </Typography>
                </Stack>
                
                {troubleshootingGuide ? (
                  <Box>
                    <Typography variant="body2" sx={{ whiteSpace: 'pre-line' }}>
                      {troubleshootingGuide}
                    </Typography>
                  </Box>
                ) : (
                  <Box textAlign="center" py={2}>
                    <Help sx={{ fontSize: 48, color: 'text.secondary', mb: 1 }} />
                    <Typography variant="body2" color="text.secondary">
                      No troubleshooting guide available
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Contact maintenance team for assistance
                    </Typography>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>

          {/* Quick Diagnostic Actions */}
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Quick Diagnostic Actions
                </Typography>
                <Stack direction="row" spacing={2} flexWrap="wrap">
                  <Button
                    variant="outlined"
                    startIcon={<Assignment />}
                    onClick={handleCreateTask}
                    size="small"
                  >
                    Report Issue
                  </Button>
                  <Button
                    variant="outlined"
                    startIcon={<Build />}
                    onClick={() => navigate(`/tasks/create?equipment=${id}&type=maintenance`)}
                    size="small"
                  >
                    Schedule Maintenance
                  </Button>
                  <Button
                    variant="outlined"
                    startIcon={<Warning />}
                    onClick={() => {
                      // This would open a modal to update equipment status
                      console.log('Update status clicked');
                    }}
                    size="small"
                  >
                    Update Status
                  </Button>
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </TabPanel>

      <TabPanel value={selectedTab} index={6}>
        {/* Audit Trail */}
        <EquipmentAuditLog 
          equipmentId={id || ''} 
          onRollback={(restoredEquipment) => {
            // Handle equipment rollback
            setEquipment(restoredEquipment);
            // Show success message
            console.log('Equipment rolled back successfully');
          }}
        />
      </TabPanel>

      {/* Image Gallery Dialog */}
      <Dialog
        open={imageGalleryOpen}
        onClose={() => setImageGalleryOpen(false)}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography variant="h6">
              Image Gallery ({selectedImageIndex + 1} of {images.length})
            </Typography>
            <IconButton onClick={() => setImageGalleryOpen(false)}>
              <Close />
            </IconButton>
          </Stack>
        </DialogTitle>
        <DialogContent>
          {images[selectedImageIndex] && (
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                minHeight: 400
              }}
            >
              <Box
                component="img"
                src={images[selectedImageIndex].preview || images[selectedImageIndex].url}
                alt={images[selectedImageIndex].name}
                sx={{
                  maxWidth: '100%',
                  maxHeight: '70vh',
                  objectFit: 'contain'
                }}
              />
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setSelectedImageIndex(Math.max(0, selectedImageIndex - 1))}
            disabled={selectedImageIndex === 0}
          >
            Previous
          </Button>
          <Button
            onClick={() => setSelectedImageIndex(Math.min(images.length - 1, selectedImageIndex + 1))}
            disabled={selectedImageIndex === images.length - 1}
          >
            Next
          </Button>
        </DialogActions>
      </Dialog>

      {/* File Preview Dialog */}
      {selectedFile && (
        <FilePreview
          file={selectedFile}
          open={filePreviewOpen}
          onClose={() => setFilePreviewOpen(false)}
        />
      )}

      {/* QR Code Modal */}
      {qrCodeData && (
        <QRCodeModal
          open={qrCodeModalOpen}
          onClose={() => setQrCodeModalOpen(false)}
          qrCodeData={qrCodeData}
          machineInfo={{
            id: equipment.id,
            code: equipment.code || equipment.id,
            name: equipment.name,
            location: equipment.location,
            type: equipment.type,
            status: equipment.status
          }}
        />
      )}
    </Box>
  );
};

export default EquipmentDetailPage;