import React, { useState, useEffect, useCallback } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Tabs,
  Tab,
  IconButton,
  Chip,
  Grid,
  Card,
  CardContent,
  TextField,
  Alert,
  Collapse,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Checkbox,
  FormControlLabel,
  Stack
} from '@mui/material';
import {
  Close as CloseIcon,
  AccessTime,
  Inventory,
  CheckCircle,
  Assignment,
  Note,
  PlayArrow,
  Pause
} from '@mui/icons-material';
import { 
  WorkOrder, 
  WorkOrderStatus, 
  WorkNote, 
  WorkNoteType,
  FileAttachment,
  SignatureRequirement,
  SignatureType,
  EmployeeRole,
  QualityRating,
  CustomerSatisfaction
} from '../../types';
import TimeTracker from './TimeTracker';
import MaterialConsumption from './MaterialConsumption';
import DigitalSignature from './DigitalSignature';
import WorkNotes from './WorkNotes';
import QualityRatingModal from './QualityRatingModal';
import CustomerSatisfactionModal from './CustomerSatisfactionModal';
import FileUpload from '../common/FileUpload';
import StatusChip from '../common/StatusChip';
import { WorkOrderSyncStatus } from './WorkOrderSyncStatus';
import { useWorkOrderState, useWorkOrderStatusTransitions } from '../../hooks/useWorkOrderState';
import { workOrderNotesService } from '../../services/workOrderNotesService';

interface WorkOrderModalProps {
  open: boolean;
  workOrder: WorkOrder | null;
  onClose: () => void;
  onUpdate: (updates: Partial<WorkOrder>) => void;
  mode: 'view' | 'execute' | 'complete';
  currentUserId?: string;
  currentUserRole?: EmployeeRole;
}

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

const TabPanel: React.FC<TabPanelProps> = ({ children, value, index }) => (
  <div hidden={value !== index} style={{ paddingTop: 16 }}>
    {value === index && children}
  </div>
);const WorkOrderModal: React.FC<WorkOrderModalProps> = ({
  open,
  workOrder,
  onClose,
  onUpdate,
  mode,
  currentUserId = 'current_user'
}) => {
  const [activeTab, setActiveTab] = useState(0);
  const [showInstructions, setShowInstructions] = useState(true);
  const [qualityRatingModalOpen, setQualityRatingModalOpen] = useState(false);
  const [customerSatisfactionModalOpen, setCustomerSatisfactionModalOpen] = useState(false);

  // Use work order state management hooks
  const workOrderState = workOrder ? useWorkOrderState({ 
    workOrderId: workOrder.id,
    autoSync: true 
  }) : null;
  
  const statusTransitions = workOrder ? useWorkOrderStatusTransitions(workOrder.id) : null;

  // Get the current work order with optimistic updates applied
  const currentWorkOrder = workOrderState?.workOrder || workOrder;

  // Initialize component state when work order changes
  useEffect(() => {
    if (currentWorkOrder) {
      // Component state initialization if needed
    }
  }, [currentWorkOrder]);

  // Handle work order status transitions
  const handleStatusChange = useCallback(async (newStatus: WorkOrderStatus) => {
    if (!workOrderState || !currentWorkOrder) return;
    
    try {
      await workOrderState.updateStatus(newStatus);
      
      // Also update through the parent component for immediate UI feedback
      const updates: Partial<WorkOrder> = {
        status: newStatus
      };

      if (newStatus === WorkOrderStatus.COMPLETED) {
        updates.completedAt = new Date();
        updates.actualDuration = calculateTotalDuration();
      }

      onUpdate(updates);
    } catch (error) {
      console.error('Failed to update work order status:', error);
      // Handle error - could show a toast notification
    }
  }, [workOrderState, currentWorkOrder, onUpdate]);

  // Calculate total duration from time sessions
  const calculateTotalDuration = (): number => {
    if (!currentWorkOrder?.timeTracking) return 0;
    return currentWorkOrder.timeTracking.reduce((total, session) => total + session.totalDuration, 0);
  };

  // Handle time tracking events
  const handleTimeSessionStart = useCallback(async () => {
    await handleStatusChange(WorkOrderStatus.IN_PROGRESS);
  }, [handleStatusChange]);

  const handleTimeSessionPause = useCallback(async (reason?: string) => {
    await handleStatusChange(WorkOrderStatus.PAUSED);
  }, [handleStatusChange]);

  const handleTimeSessionResume = useCallback(async () => {
    await handleStatusChange(WorkOrderStatus.IN_PROGRESS);
  }, [handleStatusChange]);

  const handleTimeSessionEnd = useCallback(() => {
    // Don't automatically complete - let user decide
    setActiveTab(4); // Switch to completion tab
  }, []);

  // Handle material consumption
  const handleMaterialConsume = useCallback(async (consumption: any) => {
    if (!workOrderState || !currentWorkOrder) return;
    
    try {
      await workOrderState.addMaterialConsumption(currentWorkOrder.id, consumption);
      
      // Also update through parent for immediate UI feedback
      const updatedConsumption = [...(currentWorkOrder.materialConsumption || []), consumption];
      onUpdate({ materialConsumption: updatedConsumption });
    } catch (error) {
      console.error('Failed to add material consumption:', error);
    }
  }, [workOrderState, currentWorkOrder, onUpdate]);

  const handleMaterialEdit = useCallback((consumptionId: string, updates: any) => {
    if (!currentWorkOrder) return;
    
    const updatedConsumption = currentWorkOrder.materialConsumption?.map(item =>
      item.id === consumptionId ? { ...item, ...updates } : item
    ) || [];
    
    onUpdate({ materialConsumption: updatedConsumption });
  }, [currentWorkOrder, onUpdate]);

  const handleMaterialRemove = useCallback((consumptionId: string) => {
    if (!currentWorkOrder) return;
    
    const updatedConsumption = currentWorkOrder.materialConsumption?.filter(
      item => item.id !== consumptionId
    ) || [];
    
    onUpdate({ materialConsumption: updatedConsumption });
  }, [currentWorkOrder, onUpdate]);

  // Handle quality rating
  const handleQualityRatingSubmit = useCallback(async (rating: QualityRating) => {
    if (!currentWorkOrder) return;
    
    try {
      // Update work order with quality rating
      const updates: Partial<WorkOrder> = {
        qualityRating: rating.overallRating
      };
      
      onUpdate(updates);
      
      // In a real implementation, this would also save the detailed rating
      console.log('Quality rating submitted:', rating);
      
    } catch (error) {
      console.error('Failed to submit quality rating:', error);
    }
  }, [currentWorkOrder, onUpdate]);

  // Handle customer satisfaction
  const handleCustomerSatisfactionSubmit = useCallback(async (satisfaction: CustomerSatisfaction) => {
    if (!currentWorkOrder) return;
    
    try {
      // Update work order with customer satisfaction
      const updates: Partial<WorkOrder> = {
        customerSatisfaction: satisfaction.rating
      };
      
      onUpdate(updates);
      
      // In a real implementation, this would also save the detailed satisfaction data
      console.log('Customer satisfaction submitted:', satisfaction);
      
    } catch (error) {
      console.error('Failed to submit customer satisfaction:', error);
    }
  }, [currentWorkOrder, onUpdate]);

  // Handle digital signatures
  const handleSignatureCapture = useCallback(async (signatureData: any) => {
    if (!workOrderState || !currentWorkOrder) return;
    
    const signature = {
      id: `signature_${Date.now()}`,
      workOrderId: currentWorkOrder.id,
      signatureType: signatureData.signatureType,
      signerName: signatureData.signerName,
      signerId: currentUserId,
      signatureData: signatureData.signatureImage,
      timestamp: new Date(),
      deviceInfo: navigator.userAgent
    };
    
    try {
      await workOrderState.addSignature(currentWorkOrder.id, signature);
      
      // Also update through parent for immediate UI feedback
      const updatedSignatures = [...(currentWorkOrder.signatures || []), signature];
      onUpdate({ signatures: updatedSignatures });
    } catch (error) {
      console.error('Failed to add signature:', error);
    }
  }, [workOrderState, currentWorkOrder, onUpdate, currentUserId]);

  // Handle work notes
  const handleAddNote = useCallback((noteData: Omit<WorkNote, 'id' | 'createdAt'>) => {
    if (!currentWorkOrder) return;
    
    const note: WorkNote = {
      id: `note_${Date.now()}`,
      createdAt: new Date(),
      ...noteData
    };
    
    const updatedNotes = [...(currentWorkOrder.notes || []), note];
    onUpdate({ notes: updatedNotes });
  }, [currentWorkOrder, onUpdate]);

  const handleUpdateNote = useCallback((noteId: string, updates: Partial<WorkNote>) => {
    if (!currentWorkOrder) return;
    
    const updatedNotes = (currentWorkOrder.notes || []).map(note =>
      note.id === noteId ? { ...note, ...updates } : note
    );
    onUpdate({ notes: updatedNotes });
  }, [currentWorkOrder, onUpdate]);

  const handleDeleteNote = useCallback((noteId: string) => {
    if (!currentWorkOrder) return;
    
    const updatedNotes = (currentWorkOrder.notes || []).filter(note => note.id !== noteId);
    onUpdate({ notes: updatedNotes });
  }, [currentWorkOrder, onUpdate]);

  const handleExportNotes = useCallback(async () => {
    if (!currentWorkOrder) return;
    
    try {
      await workOrderNotesService.exportNotes(
        currentWorkOrder.id,
        currentWorkOrder.notes || [],
        {
          format: 'pdf',
          includeAttachments: true
        },
        currentWorkOrder.title
      );
    } catch (error) {
      console.error('Failed to export notes:', error);
    }
  }, [currentWorkOrder]);  
// Get signature requirements based on work order
  const getSignatureRequirements = (): SignatureRequirement[] => {
    const requirements: SignatureRequirement[] = [
      {
        signatureType: SignatureType.TECHNICIAN_COMPLETION,
        required: true,
        signerRole: EmployeeRole.TECHNICIAN,
        description: 'Technician confirms work completion'
      }
    ];

    // Add supervisor approval for high priority or complex work
    if (currentWorkOrder?.priority === 'urgent' || currentWorkOrder?.priority === 'high') {
      requirements.push({
        signatureType: SignatureType.SUPERVISOR_APPROVAL,
        required: true,
        signerRole: EmployeeRole.ADMINISTRATOR,
        description: 'Supervisor approval required for high priority work'
      });
    }

    return requirements;
  };

  // Check if work order can be completed
  const canCompleteWorkOrder = (): boolean => {
    if (!currentWorkOrder) return false;
    
    const hasTimeTracking = currentWorkOrder.timeTracking && currentWorkOrder.timeTracking.length > 0;
    const hasRequiredSignatures = getSignatureRequirements().every(req => 
      req.required ? currentWorkOrder.signatures?.some(sig => sig.signatureType === req.signatureType) : true
    );
    
    return hasTimeTracking && hasRequiredSignatures;
  };

  // Handle work order completion
  const handleCompleteWorkOrder = useCallback(() => {
    if (!canCompleteWorkOrder()) return;
    
    handleStatusChange(WorkOrderStatus.COMPLETED);
    onClose();
  }, [canCompleteWorkOrder, handleStatusChange, onClose]);

  // Get status color for work order
  const getStatusColor = (status: WorkOrderStatus) => {
    switch (status) {
      case WorkOrderStatus.ASSIGNED: return 'default';
      case WorkOrderStatus.IN_PROGRESS: return 'info';
      case WorkOrderStatus.PAUSED: return 'warning';
      case WorkOrderStatus.COMPLETED: return 'success';
      case WorkOrderStatus.VERIFIED: return 'success';
      case WorkOrderStatus.CANCELLED: return 'error';
      default: return 'default';
    }
  };

  if (!workOrder) return null;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      PaperProps={{
        sx: { height: '90vh', maxHeight: '90vh' }
      }}
    >
      <DialogTitle>
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Box>
            <Typography variant="h6" component="div">
              {currentWorkOrder.title}
            </Typography>
            <Box display="flex" alignItems="center" gap={1} mt={1}>
              <StatusChip status={currentWorkOrder.status} />
              <Chip label={currentWorkOrder.priority} size="small" color="primary" variant="outlined" />
              <Chip label={currentWorkOrder.equipment} size="small" variant="outlined" />
              {workOrderState && (
                <WorkOrderSyncStatus 
                  workOrderId={currentWorkOrder.id} 
                  compact 
                />
              )}
            </Box>
          </Box>
          <IconButton onClick={onClose} size="large">
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogTitle>

      <DialogContent sx={{ p: 0 }}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs value={activeTab} onChange={(_, newValue) => setActiveTab(newValue)}>
            <Tab 
              label="Overview" 
              icon={<Assignment />} 
              iconPosition="start"
            />
            <Tab 
              label="Time Tracking" 
              icon={<AccessTime />} 
              iconPosition="start"
              disabled={mode === 'view'}
            />
            <Tab 
              label="Materials" 
              icon={<Inventory />} 
              iconPosition="start"
              disabled={mode === 'view'}
            />
            <Tab 
              label="Notes & Photos" 
              icon={<Note />} 
              iconPosition="start"
            />
            <Tab 
              label="Completion" 
              icon={<CheckCircle />} 
              iconPosition="start"
              disabled={mode === 'view' || currentWorkOrder.status === WorkOrderStatus.ASSIGNED}
            />
          </Tabs>
        </Box>

        <Box sx={{ p: 3, height: 'calc(90vh - 200px)', overflow: 'auto' }}>
          {/* Overview Tab */}
          <TabPanel value={activeTab} index={0}>
            <Grid container spacing={3}>
              {/* Work Order Details */}
              <Grid item xs={12} md={8}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      Work Order Details
                    </Typography>
                    <Grid container spacing={2}>
                      <Grid item xs={6}>
                        <Typography variant="body2" color="text.secondary">
                          Assigned Date
                        </Typography>
                        <Typography variant="body1">
                          {currentWorkOrder.assignedAt.toLocaleDateString()}
                        </Typography>
                      </Grid>
                      <Grid item xs={6}>
                        <Typography variant="body2" color="text.secondary">
                          Due Date
                        </Typography>
                        <Typography variant="body1">
                          {currentWorkOrder.dueDate.toLocaleDateString()}
                        </Typography>
                      </Grid>
                      <Grid item xs={6}>
                        <Typography variant="body2" color="text.secondary">
                          Location
                        </Typography>
                        <Typography variant="body1">
                          {currentWorkOrder.location}
                        </Typography>
                      </Grid>
                      <Grid item xs={6}>
                        <Typography variant="body2" color="text.secondary">
                          Estimated Duration
                        </Typography>
                        <Typography variant="body1">
                          {currentWorkOrder.estimatedDuration} minutes
                        </Typography>
                      </Grid>
                      <Grid item xs={12}>
                        <Typography variant="body2" color="text.secondary">
                          Description
                        </Typography>
                        <Typography variant="body1">
                          {currentWorkOrder.description}
                        </Typography>
                      </Grid>
                    </Grid>
                  </CardContent>
                </Card>
              </Grid>          
    {/* Progress Summary */}
              <Grid item xs={12} md={4}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      Progress Summary
                    </Typography>
                    <Stack spacing={2}>
                      <Box>
                        <Typography variant="body2" color="text.secondary">
                          Time Spent
                        </Typography>
                        <Typography variant="h6">
                          {Math.round(calculateTotalDuration() / 60)} min
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="body2" color="text.secondary">
                          Materials Used
                        </Typography>
                        <Typography variant="h6">
                          {currentWorkOrder.materialConsumption?.length || 0} items
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="body2" color="text.secondary">
                          Notes Added
                        </Typography>
                        <Typography variant="h6">
                          {currentWorkOrder.notes?.length || 0}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="body2" color="text.secondary">
                          Signatures
                        </Typography>
                        <Typography variant="h6">
                          {currentWorkOrder.signatures?.length || 0} / {getSignatureRequirements().length}
                        </Typography>
                      </Box>
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>

              {/* Work Instructions */}
              {currentWorkOrder.instructions && (
                <Grid item xs={12}>
                  <Card>
                    <CardContent>
                      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                        <Typography variant="h6">
                          Work Instructions
                        </Typography>
                        <Button
                          size="small"
                          onClick={() => setShowInstructions(!showInstructions)}
                        >
                          {showInstructions ? 'Hide' : 'Show'}
                        </Button>
                      </Box>
                      <Collapse in={showInstructions}>
                        <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
                          {currentWorkOrder.instructions}
                        </Typography>
                      </Collapse>
                    </CardContent>
                  </Card>
                </Grid>
              )}
            </Grid>
          </TabPanel>        
  {/* Time Tracking Tab */}
          <TabPanel value={activeTab} index={1}>
            <TimeTracker
              workOrderId={currentWorkOrder.id}
              currentSession={currentWorkOrder.timeTracking?.find(session => session.isActive)}
              onSessionStart={handleTimeSessionStart}
              onSessionPause={handleTimeSessionPause}
              onSessionResume={handleTimeSessionResume}
              onSessionEnd={handleTimeSessionEnd}
            />
          </TabPanel>

          {/* Materials Tab */}
          <TabPanel value={activeTab} index={2}>
            <MaterialConsumption
              workOrderId={currentWorkOrder.id}
              requiredMaterials={[]} // This should come from work order requirements
              consumedMaterials={currentWorkOrder.materialConsumption || []}
              onMaterialConsume={handleMaterialConsume}
              onMaterialReturn={() => {}} // Implement if needed
              onMaterialEdit={handleMaterialEdit}
              onMaterialRemove={handleMaterialRemove}
              readOnly={mode === 'view'}
            />
          </TabPanel>

          {/* Notes & Photos Tab */}
          <TabPanel value={activeTab} index={3}>
            <WorkNotes
              workOrderId={currentWorkOrder.id}
              notes={currentWorkOrder.notes || []}
              onAddNote={handleAddNote}
              onUpdateNote={handleUpdateNote}
              onDeleteNote={handleDeleteNote}
              onExportNotes={handleExportNotes}
              currentUserId={currentUserId}
              readOnly={mode === 'view'}
            />
          </TabPanel>   
       {/* Completion Tab */}
          <TabPanel value={activeTab} index={4}>
            <Grid container spacing={3}>
              {/* Completion Checklist */}
              <Grid item xs={12} md={6}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      Completion Checklist
                    </Typography>
                    <List>
                      <ListItem>
                        <FormControlLabel
                          control={
                            <Checkbox
                              checked={currentWorkOrder.timeTracking && currentWorkOrder.timeTracking.length > 0}
                              disabled
                            />
                          }
                          label="Time tracking completed"
                        />
                      </ListItem>
                      <ListItem>
                        <FormControlLabel
                          control={
                            <Checkbox
                              checked={currentWorkOrder.materialConsumption && currentWorkOrder.materialConsumption.length > 0}
                              disabled
                            />
                          }
                          label="Materials recorded (if applicable)"
                        />
                      </ListItem>
                      <ListItem>
                        <FormControlLabel
                          control={
                            <Checkbox
                              checked={(currentWorkOrder.notes?.length || 0) > 0}
                              disabled
                            />
                          }
                          label="Work notes added"
                        />
                      </ListItem>
                      <ListItem>
                        <FormControlLabel
                          control={
                            <Checkbox
                              checked={getSignatureRequirements().every(req => 
                                currentWorkOrder.signatures?.some(sig => sig.signatureType === req.signatureType)
                              )}
                              disabled
                            />
                          }
                          label="Required signatures captured"
                        />
                      </ListItem>
                    </List>
                    
                    {!canCompleteWorkOrder() && (
                      <Alert severity="warning" sx={{ mt: 2 }}>
                        Complete all required items before finishing the work order.
                      </Alert>
                    )}
                  </CardContent>
                </Card>
              </Grid>

              {/* Digital Signatures */}
              <Grid item xs={12} md={6}>
                <DigitalSignature
                  workOrderId={currentWorkOrder.id}
                  requiredSignatures={getSignatureRequirements()}
                  existingSignatures={currentWorkOrder.signatures || []}
                  onSignatureCapture={handleSignatureCapture}
                  disabled={mode === 'view'}
                />
              </Grid>

              {/* Quality Rating and Customer Satisfaction */}
              {(currentWorkOrder.status === WorkOrderStatus.COMPLETED || currentWorkOrder.status === WorkOrderStatus.VERIFIED) && (
                <>
                  <Grid item xs={12} md={6}>
                    <Card>
                      <CardContent>
                        <Typography variant="h6" gutterBottom>
                          Quality Assessment
                        </Typography>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          {currentWorkOrder.qualityRating ? (
                            <Box>
                              <Typography variant="body2" color="text.secondary">
                                Quality Rating: {currentWorkOrder.qualityRating}/5
                              </Typography>
                              <Chip 
                                label="Rated" 
                                color="success" 
                                size="small" 
                                sx={{ mt: 1 }}
                              />
                            </Box>
                          ) : (
                            <Button
                              variant="outlined"
                              onClick={() => setQualityRatingModalOpen(true)}
                              disabled={mode === 'view'}
                            >
                              Rate Work Quality
                            </Button>
                          )}
                        </Box>
                      </CardContent>
                    </Card>
                  </Grid>

                  <Grid item xs={12} md={6}>
                    <Card>
                      <CardContent>
                        <Typography variant="h6" gutterBottom>
                          Customer Feedback
                        </Typography>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          {currentWorkOrder.customerSatisfaction ? (
                            <Box>
                              <Typography variant="body2" color="text.secondary">
                                Customer Satisfaction: {currentWorkOrder.customerSatisfaction}/5
                              </Typography>
                              <Chip 
                                label="Feedback Received" 
                                color="success" 
                                size="small" 
                                sx={{ mt: 1 }}
                              />
                            </Box>
                          ) : (
                            <Button
                              variant="outlined"
                              onClick={() => setCustomerSatisfactionModalOpen(true)}
                              disabled={mode === 'view'}
                            >
                              Collect Customer Feedback
                            </Button>
                          )}
                        </Box>
                      </CardContent>
                    </Card>
                  </Grid>
                </>
              )}
            </Grid>
          </TabPanel>
        </Box>
      </DialogContent>   
   <DialogActions sx={{ p: 3, borderTop: 1, borderColor: 'divider' }}>
        <Box display="flex" justifyContent="space-between" width="100%">
          <Box>
            {/* Status Action Buttons */}
            {mode === 'execute' && currentWorkOrder.status === WorkOrderStatus.ASSIGNED && (
              <Button
                variant="contained"
                color="success"
                startIcon={<PlayArrow />}
                onClick={() => setActiveTab(1)}
              >
                Start Work
              </Button>
            )}
            
            {mode === 'execute' && currentWorkOrder.status === WorkOrderStatus.IN_PROGRESS && (
              <Button
                variant="contained"
                color="warning"
                startIcon={<Pause />}
                onClick={() => handleStatusChange(WorkOrderStatus.PAUSED)}
              >
                Pause Work
              </Button>
            )}
            
            {mode === 'execute' && currentWorkOrder.status === WorkOrderStatus.PAUSED && (
              <Button
                variant="contained"
                color="success"
                startIcon={<PlayArrow />}
                onClick={() => handleStatusChange(WorkOrderStatus.IN_PROGRESS)}
              >
                Resume Work
              </Button>
            )}
          </Box>

          <Box display="flex" gap={2}>
            <Button onClick={onClose} variant="outlined">
              {mode === 'view' ? 'Close' : 'Cancel'}
            </Button>
            
            {mode === 'execute' && (
              <Button
                variant="contained"
                color="success"
                startIcon={<CheckCircle />}
                onClick={handleCompleteWorkOrder}
                disabled={!canCompleteWorkOrder()}
              >
                Complete Work Order
              </Button>
            )}
          </Box>
        </Box>
      </DialogActions>

      {/* Quality Rating Modal */}
      {currentWorkOrder && (
        <QualityRatingModal
          open={qualityRatingModalOpen}
          workOrder={currentWorkOrder}
          onClose={() => setQualityRatingModalOpen(false)}
          onSubmit={handleQualityRatingSubmit}
          currentUser={{
            id: currentUserId,
            name: 'Current User' // This should come from user context
          }}
        />
      )}

      {/* Customer Satisfaction Modal */}
      {currentWorkOrder && (
        <CustomerSatisfactionModal
          open={customerSatisfactionModalOpen}
          workOrder={currentWorkOrder}
          onClose={() => setCustomerSatisfactionModalOpen(false)}
          onSubmit={handleCustomerSatisfactionSubmit}
          customerInfo={{
            name: 'Customer' // This could be enhanced with actual customer data
          }}
        />
      )}
    </Dialog>
  );
};

export default WorkOrderModal;