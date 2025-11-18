import React from 'react';
import { Chip } from '@mui/material';
import { TaskStatus, Priority } from '../../types';

interface StatusChipProps {
  status: TaskStatus | Priority | string;
  variant?: 'filled' | 'outlined';
  size?: 'small' | 'medium';
}

const getStatusColor = (status: string) => {
  switch (status.toLowerCase()) {
    case 'completed':
      return 'success';
    case 'in_progress':
      return 'info';
    case 'delayed':
    case 'urgent':
      return 'error';
    case 'for_confirmation':
    case 'upcoming':
      return 'warning';
    case 'on_hold':
    case 'canceled':
      return 'default';
    case 'missed':
      return 'error';
    default:
      return 'default';
  }
};

const StatusChip: React.FC<StatusChipProps> = ({ 
  status, 
  variant = 'filled', 
  size = 'small' 
}) => {
  const formatLabel = (status: string) => {
    return status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  return (
    <Chip
      label={formatLabel(status)}
      color={getStatusColor(status) as any}
      variant={variant}
      size={size}
      sx={{ fontWeight: 500 }}
    />
  );
};

export default StatusChip;