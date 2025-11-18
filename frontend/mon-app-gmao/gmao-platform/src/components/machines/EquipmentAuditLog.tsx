import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  IconButton,
  Collapse,
  TextField,
  MenuItem,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  Tooltip,
  Avatar,
  Stack,
  Divider
} from '@mui/material';
import {
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  History as HistoryIcon,
  Person as PersonIcon,
  Schedule as ScheduleIcon,
  Info as InfoIcon,
  Restore as RestoreIcon,
  FilterList as FilterIcon
} from '@mui/icons-material';
import { format } from 'date-fns';
import {
  EquipmentAuditEntry,
  EquipmentFieldChange,
  EquipmentVersion,
  AuditLogFilter,
  MachineProps
} from '../../types';
import { equipmentAuditService } from '../../services/equipmentAuditService';

interface EquipmentAuditLogProps {
  equipmentId: string;
  onRollback?: (equipment: MachineProps) => void;
}

interface ExpandedRows {
  [key: string]: boolean;
}

export const EquipmentAuditLog: React.FC<EquipmentAuditLogProps> = ({
  equipmentId,
  onRollback
}) => {
  const [auditEntries, setAuditEntries] = useState<EquipmentAuditEntry[]>([]);
  const [versions, setVersions] = useState<EquipmentVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedRows, setExpandedRows] = useState<ExpandedRows>({});
  const [showVersionHistory, setShowVersionHistory] = useState(false);
  const [rollbackDialogOpen, setRollbackDialogOpen] = useState(false);
  const [selectedVersion, setSelectedVersion] = useState<EquipmentVersion | null>(null);
  const [rollbackReason, setRollbackReason] = useState('');
  const [filter, setFilter] = useState<AuditLogFilter>({
    limit: 50,
    offset: 0
  });

  useEffect(() => {
    loadAuditData();
  }, [equipmentId, filter]);

  const loadAuditData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [auditResponse, versionResponse] = await Promise.all([
        equipmentAuditService.getAuditTrail(equipmentId, filter),
        equipmentAuditService.getVersionHistory(equipmentId)
      ]);

      setAuditEntries(auditResponse.entries);
      setVersions(versionResponse.versions);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load audit data');
    } finally {
      setLoading(false);
    }
  };

  const handleExpandRow = (entryId: string) => {
    setExpandedRows(prev => ({
      ...prev,
      [entryId]: !prev[entryId]
    }));
  };

  const handleRollback = async () => {
    if (!selectedVersion) return;

    try {
      const restoredEquipment = await equipmentAuditService.rollbackToVersion(
        equipmentId,
        selectedVersion.version,
        'current_user', // In real app, get from auth context
        'Current User',
        rollbackReason
      );

      if (onRollback) {
        onRollback(restoredEquipment);
      }

      setRollbackDialogOpen(false);
      setSelectedVersion(null);
      setRollbackReason('');
      loadAuditData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to rollback');
    }
  };

  const getActionColor = (action: string) => {
    switch (action) {
      case 'created': return 'success';
      case 'updated': return 'primary';
      case 'deleted': return 'error';
      case 'status_changed': return 'warning';
      case 'file_added': return 'info';
      case 'file_removed': return 'secondary';
      default: return 'default';
    }
  };

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'created': return '➕';
      case 'updated': return '✏️';
      case 'deleted': return '🗑️';
      case 'status_changed': return '🔄';
      case 'file_added': return '📎';
      case 'file_removed': return '🗂️';
      default: return '📝';
    }
  };

  const formatChangeValue = (value: any): string => {
    if (value === null || value === undefined) return 'N/A';
    if (value instanceof Date) return format(value, 'PPp');
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    if (Array.isArray(value)) return value.join(', ');
    return String(value);
  };

  const renderChangeDetails = (changes: EquipmentFieldChange[]) => (
    <Box sx={{ mt: 2 }}>
      <Typography variant="subtitle2" gutterBottom>
        Changes Made:
      </Typography>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Field</TableCell>
            <TableCell>Previous Value</TableCell>
            <TableCell>New Value</TableCell>
            <TableCell>Change Type</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {changes.map((change, index) => (
            <TableRow key={index}>
              <TableCell>
                <Typography variant="body2" fontWeight="medium">
                  {change.fieldLabel}
                </Typography>
              </TableCell>
              <TableCell>
                <Typography 
                  variant="body2" 
                  color={change.changeType === 'added' ? 'text.secondary' : 'text.primary'}
                >
                  {formatChangeValue(change.oldValue)}
                </Typography>
              </TableCell>
              <TableCell>
                <Typography 
                  variant="body2" 
                  color={change.changeType === 'removed' ? 'text.secondary' : 'text.primary'}
                >
                  {formatChangeValue(change.newValue)}
                </Typography>
              </TableCell>
              <TableCell>
                <Chip 
                  label={change.changeType} 
                  size="small"
                  color={
                    change.changeType === 'added' ? 'success' :
                    change.changeType === 'removed' ? 'error' : 'primary'
                  }
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Box>
  );

  const renderVersionHistory = () => (
    <Dialog 
      open={showVersionHistory} 
      onClose={() => setShowVersionHistory(false)}
      maxWidth="md"
      fullWidth
    >
      <DialogTitle>
        <Stack direction="row" alignItems="center" spacing={1}>
          <HistoryIcon />
          <Typography variant="h6">Version History</Typography>
        </Stack>
      </DialogTitle>
      <DialogContent>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Version</TableCell>
              <TableCell>Created</TableCell>
              <TableCell>Created By</TableCell>
              <TableCell>Reason</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {versions.map((version) => (
              <TableRow key={version.id}>
                <TableCell>
                  <Chip 
                    label={`v${version.version}`} 
                    color="primary" 
                    size="small"
                  />
                </TableCell>
                <TableCell>
                  {format(version.createdAt, 'PPp')}
                </TableCell>
                <TableCell>{version.createdBy}</TableCell>
                <TableCell>
                  <Typography variant="body2" noWrap>
                    {version.changeReason || 'No reason provided'}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Tooltip title="Rollback to this version">
                    <IconButton
                      size="small"
                      onClick={() => {
                        setSelectedVersion(version);
                        setRollbackDialogOpen(true);
                      }}
                      disabled={version.version === versions[0]?.version}
                    >
                      <RestoreIcon />
                    </IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setShowVersionHistory(false)}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );

  const renderRollbackDialog = () => (
    <Dialog 
      open={rollbackDialogOpen} 
      onClose={() => setRollbackDialogOpen(false)}
      maxWidth="sm"
      fullWidth
    >
      <DialogTitle>Confirm Rollback</DialogTitle>
      <DialogContent>
        <Alert severity="warning" sx={{ mb: 2 }}>
          This will restore the equipment to version {selectedVersion?.version}. 
          This action will create a new audit entry and cannot be undone.
        </Alert>
        <TextField
          fullWidth
          multiline
          rows={3}
          label="Reason for rollback"
          value={rollbackReason}
          onChange={(e) => setRollbackReason(e.target.value)}
          required
          helperText="Please provide a reason for this rollback"
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setRollbackDialogOpen(false)}>
          Cancel
        </Button>
        <Button 
          onClick={handleRollback}
          variant="contained"
          color="warning"
          disabled={!rollbackReason.trim()}
        >
          Rollback
        </Button>
      </DialogActions>
    </Dialog>
  );

  if (loading) {
    return (
      <Card>
        <CardContent>
          <Typography>Loading audit trail...</Typography>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent>
          <Alert severity="error">{error}</Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent>
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="h6" component="h3">
            Audit Trail
          </Typography>
          <Stack direction="row" spacing={1}>
            <Button
              startIcon={<HistoryIcon />}
              onClick={() => setShowVersionHistory(true)}
              size="small"
            >
              Version History ({versions.length})
            </Button>
            <Button
              startIcon={<FilterIcon />}
              size="small"
              variant="outlined"
            >
              Filter
            </Button>
          </Stack>
        </Stack>

        {auditEntries.length === 0 ? (
          <Alert severity="info">
            No audit entries found for this equipment.
          </Alert>
        ) : (
          <TableContainer component={Paper} variant="outlined">
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell width="50px"></TableCell>
                  <TableCell>Action</TableCell>
                  <TableCell>User</TableCell>
                  <TableCell>Timestamp</TableCell>
                  <TableCell>Changes</TableCell>
                  <TableCell>Reason</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {auditEntries.map((entry) => (
                  <React.Fragment key={entry.id}>
                    <TableRow hover>
                      <TableCell>
                        <IconButton
                          size="small"
                          onClick={() => handleExpandRow(entry.id)}
                        >
                          {expandedRows[entry.id] ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                        </IconButton>
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" alignItems="center" spacing={1}>
                          <span>{getActionIcon(entry.action)}</span>
                          <Chip
                            label={entry.action.replace('_', ' ')}
                            color={getActionColor(entry.action) as any}
                            size="small"
                          />
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" alignItems="center" spacing={1}>
                          <Avatar sx={{ width: 24, height: 24 }}>
                            <PersonIcon fontSize="small" />
                          </Avatar>
                          <Box>
                            <Typography variant="body2" fontWeight="medium">
                              {entry.userName}
                            </Typography>
                            {entry.userRole && (
                              <Typography variant="caption" color="text.secondary">
                                {entry.userRole}
                              </Typography>
                            )}
                          </Box>
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" alignItems="center" spacing={1}>
                          <ScheduleIcon fontSize="small" color="action" />
                          <Typography variant="body2">
                            {format(entry.timestamp, 'PPp')}
                          </Typography>
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {entry.changes.length} field{entry.changes.length !== 1 ? 's' : ''} changed
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" noWrap>
                          {entry.reason || 'No reason provided'}
                        </Typography>
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell colSpan={6} sx={{ py: 0 }}>
                        <Collapse in={expandedRows[entry.id]} timeout="auto" unmountOnExit>
                          <Box sx={{ p: 2, bgcolor: 'grey.50' }}>
                            {renderChangeDetails(entry.changes)}
                            
                            {entry.ipAddress && (
                              <Box sx={{ mt: 2 }}>
                                <Typography variant="caption" color="text.secondary">
                                  IP Address: {entry.ipAddress}
                                </Typography>
                              </Box>
                            )}
                          </Box>
                        </Collapse>
                      </TableCell>
                    </TableRow>
                  </React.Fragment>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        {renderVersionHistory()}
        {renderRollbackDialog()}
      </CardContent>
    </Card>
  );
};

export default EquipmentAuditLog;