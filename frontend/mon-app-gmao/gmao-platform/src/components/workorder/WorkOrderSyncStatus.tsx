import React from 'react';
import {
  Box,
  Chip,
  IconButton,
  Tooltip,
  Typography,
  Alert,
  LinearProgress,
  Button,
  Stack
} from '@mui/material';
import {
  CloudOff,
  CloudDone,
  Sync,
  Warning,
  Refresh,
  WifiOff,
  CheckCircle,
  Error as ErrorIcon
} from '@mui/icons-material';
import { useWorkOrderContext } from '../../contexts/WorkOrderContext';

interface WorkOrderSyncStatusProps {
  workOrderId?: string;
  compact?: boolean;
  showDetails?: boolean;
}

export const WorkOrderSyncStatus: React.FC<WorkOrderSyncStatusProps> = ({
  workOrderId,
  compact = false,
  showDetails = false
}) => {
  const { state, syncWorkOrders, retryFailedUpdates } = useWorkOrderContext();

  const isOnline = state.isOnline;
  const syncQueue = workOrderId 
    ? state.syncQueue.filter(update => update.workOrderId === workOrderId)
    : state.syncQueue;
  const optimisticUpdates = workOrderId 
    ? state.optimisticUpdates[workOrderId] || []
    : Object.values(state.optimisticUpdates).flat();
  const errors = workOrderId 
    ? state.errors[workOrderId] ? [state.errors[workOrderId]] : []
    : Object.values(state.errors).filter(Boolean);

  const hasPendingChanges = syncQueue.length > 0;
  const hasOptimisticUpdates = optimisticUpdates.length > 0;
  const hasErrors = errors.length > 0;
  const lastSync = state.lastSync;

  const handleSync = async () => {
    try {
      await syncWorkOrders();
    } catch (error) {
      console.error('Manual sync failed:', error);
    }
  };

  const handleRetry = async () => {
    try {
      await retryFailedUpdates();
    } catch (error) {
      console.error('Retry failed:', error);
    }
  };

  const getSyncStatusIcon = () => {
    if (!isOnline) return <WifiOff color="error" />;
    if (hasErrors) return <ErrorIcon color="error" />;
    if (hasPendingChanges || hasOptimisticUpdates) return <Sync color="warning" />;
    return <CloudDone color="success" />;
  };

  const getSyncStatusText = () => {
    if (!isOnline) return 'Offline';
    if (hasErrors) return 'Sync Error';
    if (hasPendingChanges) return `${syncQueue.length} Pending`;
    if (hasOptimisticUpdates) return 'Syncing...';
    return 'Synced';
  };

  const getSyncStatusColor = (): 'default' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning' => {
    if (!isOnline || hasErrors) return 'error';
    if (hasPendingChanges || hasOptimisticUpdates) return 'warning';
    return 'success';
  };

  if (compact) {
    return (
      <Box display="flex" alignItems="center" gap={1}>
        <Tooltip title={getSyncStatusText()}>
          <Chip
            icon={getSyncStatusIcon()}
            label={getSyncStatusText()}
            color={getSyncStatusColor()}
            size="small"
            variant={hasPendingChanges ? 'outlined' : 'filled'}
          />
        </Tooltip>
        
        {(hasPendingChanges || hasErrors) && isOnline && (
          <Tooltip title="Retry sync">
            <IconButton size="small" onClick={handleRetry}>
              <Refresh fontSize="small" />
            </IconButton>
          </Tooltip>
        )}
      </Box>
    );
  }

  return (
    <Box>
      {/* Main Status Display */}
      <Box display="flex" alignItems="center" justifyContent="space-between" mb={1}>
        <Box display="flex" alignItems="center" gap={1}>
          {getSyncStatusIcon()}
          <Typography variant="body2" fontWeight="medium">
            {getSyncStatusText()}
          </Typography>
          {lastSync && (
            <Typography variant="caption" color="text.secondary">
              Last sync: {lastSync.toLocaleTimeString()}
            </Typography>
          )}
        </Box>
        
        <Box display="flex" gap={1}>
          {isOnline && (
            <Button
              size="small"
              startIcon={<Sync />}
              onClick={handleSync}
              disabled={!hasPendingChanges && !hasOptimisticUpdates}
            >
              Sync Now
            </Button>
          )}
          
          {hasErrors && (
            <Button
              size="small"
              startIcon={<Refresh />}
              onClick={handleRetry}
              color="error"
            >
              Retry
            </Button>
          )}
        </Box>
      </Box>

      {/* Progress Indicator */}
      {hasOptimisticUpdates && (
        <Box mb={1}>
          <LinearProgress 
            variant="indeterminate" 
            color="primary"
            sx={{ height: 2, borderRadius: 1 }}
          />
        </Box>
      )}

      {/* Offline Alert */}
      {!isOnline && (
        <Alert 
          severity="warning" 
          icon={<CloudOff />}
          sx={{ mb: 1 }}
        >
          <Typography variant="body2">
            You're working offline. Changes will sync when connection is restored.
          </Typography>
        </Alert>
      )}

      {/* Error Alert */}
      {hasErrors && (
        <Alert 
          severity="error" 
          action={
            <Button color="inherit" size="small" onClick={handleRetry}>
              Retry
            </Button>
          }
          sx={{ mb: 1 }}
        >
          <Typography variant="body2">
            {errors.length === 1 
              ? `Sync error: ${errors[0]}`
              : `${errors.length} sync errors occurred`
            }
          </Typography>
        </Alert>
      )}

      {/* Detailed Status */}
      {showDetails && (
        <Box>
          <Stack spacing={1}>
            {/* Pending Changes */}
            {hasPendingChanges && (
              <Box display="flex" alignItems="center" gap={1}>
                <Warning color="warning" fontSize="small" />
                <Typography variant="body2">
                  {syncQueue.length} changes waiting to sync
                </Typography>
              </Box>
            )}

            {/* Optimistic Updates */}
            {hasOptimisticUpdates && (
              <Box display="flex" alignItems="center" gap={1}>
                <Sync color="primary" fontSize="small" />
                <Typography variant="body2">
                  {optimisticUpdates.length} changes being processed
                </Typography>
              </Box>
            )}

            {/* All Synced */}
            {!hasPendingChanges && !hasOptimisticUpdates && !hasErrors && isOnline && (
              <Box display="flex" alignItems="center" gap={1}>
                <CheckCircle color="success" fontSize="small" />
                <Typography variant="body2">
                  All changes synced
                </Typography>
              </Box>
            )}
          </Stack>
        </Box>
      )}
    </Box>
  );
};

// Hook for sync status information
export const useSyncStatus = (workOrderId?: string) => {
  const { state } = useWorkOrderContext();

  const syncQueue = workOrderId 
    ? state.syncQueue.filter(update => update.workOrderId === workOrderId)
    : state.syncQueue;
  
  const optimisticUpdates = workOrderId 
    ? state.optimisticUpdates[workOrderId] || []
    : Object.values(state.optimisticUpdates).flat();
  
  const errors = workOrderId 
    ? state.errors[workOrderId] ? [state.errors[workOrderId]] : []
    : Object.values(state.errors).filter(Boolean);

  return {
    isOnline: state.isOnline,
    hasPendingChanges: syncQueue.length > 0,
    hasOptimisticUpdates: optimisticUpdates.length > 0,
    hasErrors: errors.length > 0,
    pendingCount: syncQueue.length,
    optimisticCount: optimisticUpdates.length,
    errorCount: errors.length,
    lastSync: state.lastSync,
    isSyncing: optimisticUpdates.length > 0,
    needsSync: syncQueue.length > 0 || optimisticUpdates.length > 0
  };
};