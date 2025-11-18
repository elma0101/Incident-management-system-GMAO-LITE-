import React from 'react';
import { Card, CardContent, Typography, Box, Stack } from '@mui/material';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';

interface KPICardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: {
    value: number;
    isPositive: boolean;
    period: string;
  };
  color?: 'primary' | 'success' | 'warning' | 'error' | 'info';
  icon?: React.ReactElement;
}

const KPICard: React.FC<KPICardProps> = ({
  title,
  value,
  subtitle,
  trend,
  color = 'primary',
  icon
}) => {
  const getColorValue = (colorName: string) => {
    switch (colorName) {
      case 'success': return '#2E7D32';
      case 'warning': return '#F57C00';
      case 'error': return '#C62828';
      case 'info': return '#0288D1';
      default: return '#1565C0';
    }
  };

  return (
    <Card 
      sx={{ 
        height: '100%',
        border: `2px solid ${getColorValue(color)}`,
        borderRadius: 2
      }}
    >
      <CardContent sx={{ p: 3 }}>
        <Stack spacing={2}>
          {/* Header with icon */}
          <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
            <Typography 
              variant="h6" 
              sx={{ 
                fontWeight: 600,
                color: getColorValue(color),
                fontSize: '1rem'
              }}
            >
              {title}
            </Typography>
            {icon && (
              <Box sx={{ color: getColorValue(color) }}>
                {icon}
              </Box>
            )}
          </Stack>

          {/* Main value */}
          <Typography 
            variant="h3" 
            sx={{ 
              fontWeight: 700,
              color: 'text.primary',
              fontSize: '2.5rem',
              lineHeight: 1
            }}
          >
            {value}
          </Typography>

          {/* Subtitle */}
          {subtitle && (
            <Typography 
              variant="body2" 
              color="text.secondary"
              sx={{ fontSize: '0.875rem' }}
            >
              {subtitle}
            </Typography>
          )}

          {/* Trend indicator */}
          {trend && (
            <Stack direction="row" alignItems="center" spacing={0.5}>
              {trend.isPositive ? (
                <TrendingUp sx={{ color: 'success.main', fontSize: 16 }} />
              ) : (
                <TrendingDown sx={{ color: 'error.main', fontSize: 16 }} />
              )}
              <Typography 
                variant="caption" 
                sx={{ 
                  color: trend.isPositive ? 'success.main' : 'error.main',
                  fontWeight: 600
                }}
              >
                {trend.isPositive ? '+' : ''}{trend.value}% {trend.period}
              </Typography>
            </Stack>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
};

export default KPICard;