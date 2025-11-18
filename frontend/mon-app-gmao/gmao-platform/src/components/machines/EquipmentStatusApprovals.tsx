import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  Typography,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  ListItemSecondaryAction,
  Button,
  Chip,
  Box,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Alert,
  IconButton,
  Tooltip,
  Badge
} from '@mui/material';
import {
  CheckCircle as ApproveIcon,
  Cancel as RejectIcon,
  Schedule as PendingIcon,
  Info as InfoIcon,
  Refresh as RefreshIcon
} from '@mui/icons-material';
import { StatusChangeRequest } from '../../services/equipmentStatusManager';
import { useEquipmentStatus } from '../../hooks/useEquipmentStatus';
import { EquipmentStatus } from '../../types';

interface EquipmentStatusApprovalsProps {
  currentUserId: string;
  userRole: string;
  onApprovalProcessed?: (request: StatusChangeRequest, approved: boolean) => void;
}

interface ApprovalDialogState {
  open: boolean;
  request: StatusChangeRequest | null;
  action: 'approve' | 'reject' | null;
  notes: string;
}

const statusColors = {
  [EquipmentStatus.OPERATIONAL]: 'success',
  [EquipmentStatus.MAINTENANCE]: 'warning',
  [EquipmentStatus.BREAKDOWN]: 'error',
  [EquipmentStatus.STANDBY]: 'info',
  [EquipmentStatus.TESTING]: 'warning',
  [EquipmentStatus.DECOMMISSIONED]: 'default'
} as const;

export const EquipmentStatusApprovals: React.FC<EquipmentStatusApprovalsProps> = ({
  currentUserId,
  userRole,
  onApprovalProcessed
}) => {
  const [pendingRequests, setPendingRequests] = useState<StatusChangeRequest[]>([]);
  const [dialogState, setDialogState] = useState<ApprovalDialogState>({
    open: false,
    request: null,
    action: null,
    notes: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { 
    getPendingApprovals, 
    approveStatusChange,
    loading: statusLoading 
  } = useEquipmentStatus(currentUserId);

  useEffect(() => {
    loadPendingRequests();
  }, []);

  const loadPendingRequests = () => {
    try {
      const requests = getPendingApprovals();
      // Filter requests that the current user can approve based on role
      const filteredRequests = requests.filter(request => 
        canApproveRequest(request, userRole)
      );
      setPendingRequests(filteredRequests);
      setError(null);
    } catch (err) {
      setError('Failed to load pending requests');
      console.error('Error loading pending requests:', err);
    }
  };

  const canApproveRequest = (request: StatusChangeRequest, role: string): boolean => {
    // Define approval permissions based on status change and user role
    const approvalRules = {
      [EquipmentStatus.DECOMMISSIONED]: ['manager', 'admin'],
      [EquipmentStatus.STANDBY]: ['supervisor', 'manager', 'admin'],
      // Add more rules as needed
    };

    const requiredRoles = approvalRules[request.newStatus];
    return requiredRoles ? requiredRoles.includes(role) : ['supervisor', 'manager', 'admin'].includes(role);
  };

  const handleApprovalAction = (request: StatusChangeRequest, action: 'approve' | 'reject') => {
    setDialogState({
      open: true,
      request,
      action,
      notes: ''
    });
  };

  const processApproval = async () => {
    if (!dialogState.request || !dialogState.action) return;

    setLoading(true);
    setError(null);

    try {
      if (dialogState.action === 'approve') {
        const result = await approveStatusChange(
          dialogState.request.equipmentId,
          dialogState.request.equipmentId, // Using equipmentId as requestId for simplicity
          currentUserId,
          dialogState.notes || undefined
        );

        if (result.success) {
          // Remove from pending list
          setPendingRequests(prev => 
            prev.filter(r => r.equipmentId !== dialogState.request!.equipmentId)
          );
          
          if (onApprovalProcessed) {
            onApprovalProcessed(dialogState.request, true);
          }
        } else {
          setError(result.errors?.join(', ') || 'Failed to approve request');
        }
      } else {
        // Handle rejection (would need to implement rejection logic in service)
        setPendingRequests(prev => 
          prev.filter(r => r.equipmentId !== dialogState.request!.equipmentId)
        );
        
        if (onApprovalProcessed) {
          onApprovalProcessed(dialogState.request, false);
        }
      }

      closeDialog();
    } catch (err) {
      setError('An unexpected error occurred');
      console.error('Error processing approval:', err);
    } finally {
      setLoading(false);
    }
  };

  const closeDialog = () => {
    setDialogState({
      open: false,
      request: null,
      action: null,
      notes: ''
    });
  };

  const formatRequestDate = (date: Date): string => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  const getPriorityColor = (newStatus: EquipmentStatus): 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning' => {
    switch (newStatus) {
      case EquipmentStatus.BREAKDOWN:
        return 'error';
      case EquipmentStatus.DECOMMISSIONED:
        return 'warning';
      case EquipmentStatus.MAINTENANCE:
        return 'info';
      default:
        return 'default';
    }
  };

  if (!['supervisor', 'manager', 'admin'].includes(userRole)) {
    return null; // Don't show approvals to users without permission
  }

  return (
    <>
      <Card>
        <CardContent>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
            <Typography variant="h6" component="div">
              <Badge badgeContent={pendingRequests.length} color="primary">
                Status Change Approvals
              </Badge>
            </Typography>
            <Tooltip title="Refresh">
              <IconButton onClick={loadPendingRequests} size="small">
                <RefreshIcon />
              </IconButton>
            </Tooltip>
          </Box>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          {pendingRequests.length === 0 ? (
            <Box textAlign="center" py={3}>
              <PendingIcon color="disabled" sx={{ fontSize: 48, mb: 1 }} />
              <Typography variant="body2" color="text.secondary">
                No pending approval requests
              </Typography>
            </Box>
          ) : (
            <List>
              {pendingRequests.map((request, index) => (
                <ListItem key={`${request.equipmentId}-${index}`} divider>
                  <ListItemIcon>
                    <PendingIcon color="warning" />
                  </ListItemIcon>
                  <ListItemText
                    primary={
                      <Box display="flex" alignItems="center" gap={1}>
                        <Typography variant="subtitle2">
                          Equipment Status Change Request
                        </Typography>
                        <Chip
                          label={request.newStatus}
                          color={statusColors[request.newStatus]}
                          size="small"
                        />
                      </Box>
                    }
                    secondary={
                      <Box>
                        <Typography variant="body2" color="text.secondary">
                          <strong>Equipment:</strong> {request.equipmentId}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          <strong>Requested by:</strong> {request.requestedBy}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          <strong>Reason:</strong> {request.reason}
                        </Typography>
                        {request.notes && (
                          <Typography variant="body2" color="text.secondary">
                            <strong>Notes:</strong> {request.notes}
                          </Typography>
                        )}
                        <Typography variant="caption" color="text.secondary">
                          Requested: {request.scheduledDate ? formatRequestDate(request.scheduledDate) : 'Now'}
                        </Typography>
                      </Box>
                    }
                  />
                  <ListItemSecondaryAction>
                    <Box display="flex" gap={1}>
                      <Button
                        size="small"
                        variant="contained"
                        color="success"
                        startIcon={<ApproveIcon />}
                        onClick={() => handleApprovalAction(request, 'approve')}
                        disabled={loading || statusLoading}
                      >
                        Approve
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        color="error"
                        startIcon={<RejectIcon />}
                        onClick={() => handleApprovalAction(request, 'reject')}
                        disabled={loading || statusLoading}
                      >
                        Reject
                      </Button>
                    </Box>
                  </ListItemSecondaryAction>
                </ListItem>
              ))}
            </List>
          )}
        </CardContent>
      </Card>

      {/* Approval/Rejection Dialog */}
      <Dialog open={dialogState.open} onClose={closeDialog} maxWidth="sm" fullWidth>
        <DialogTitle>
          {dialogState.action === 'approve' ? 'Approve' : 'Reject'} Status Change
        </DialogTitle>
        <DialogContent>
          {dialogState.request && (
            <Box>
              <Alert 
                severity={dialogState.action === 'approve' ? 'info' : 'warning'} 
                sx={{ mb: 2 }}
              >
                You are about to {dialogState.action} a status change request for equipment{' '}
                <strong>{dialogState.request.equipmentId}</strong> to{' '}
                <strong>{dialogState.request.newStatus}</strong>.
              </Alert>

              <Box mb={2}>
                <Typography variant="subtitle2" gutterBottom>
                  Request Details:
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  <strong>Requested by:</strong> {dialogState.request.requestedBy}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  <strong>Reason:</strong> {dialogState.request.reason}
                </Typography>
                {dialogState.request.notes && (
                  <Typography variant="body2" color="text.secondary">
                    <strong>Notes:</strong> {dialogState.request.notes}
                  </Typography>
                )}
              </Box>

              <TextField
                fullWidth
                label={`${dialogState.action === 'approve' ? 'Approval' : 'Rejection'} Notes`}
                value={dialogState.notes}
                onChange={(e) => setDialogState(prev => ({ ...prev, notes: e.target.value }))}
                multiline
                rows={3}
                placeholder={`Optional notes for this ${dialogState.action}...`}
                margin="normal"
              />
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={closeDialog} disabled={loading}>
            Cancel
          </Button>
          <Button
            onClick={processApproval}
            variant="contained"
            color={dialogState.action === 'approve' ? 'success' : 'error'}
            disabled={loading}
          >
            {loading ? 'Processing...' : `${dialogState.action === 'approve' ? 'Approve' : 'Reject'}`}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};