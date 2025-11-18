import React, { useState } from 'react';
import {
  Paper,
  Box,
  Typography,
  IconButton,
  Button,
  Stack,
  Chip,
  Tooltip,
  Badge
} from '@mui/material';
import {
  ChevronLeft,
  ChevronRight,
  Add,
  Search,
  FilterList
} from '@mui/icons-material';
import { TaskProps } from '../../types';
import { formatDate } from '../../utils/formatters';
import StatusChip from '../common/StatusChip';
import { useLanguage } from '../../contexts/LanguageContext';

interface CalendarViewProps {
  tasks: TaskProps[];
  selectedDate: Date;
  onDateSelect: (date: Date) => void;
  onTaskCreate: () => void;
  viewMode: 'month' | 'week';
  onViewModeChange: (mode: 'month' | 'week') => void;
  onTaskClick?: (task: TaskProps) => void;
}

const CalendarView: React.FC<CalendarViewProps> = ({
  tasks,
  selectedDate,
  onDateSelect,
  onTaskCreate,
  viewMode,
  onViewModeChange,
  onTaskClick
}) => {
  const [currentDate, setCurrentDate] = useState(selectedDate);
  const { t } = useLanguage();

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days: (Date | null)[] = [];
    
    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }
    
    // Add all days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(year, month, day));
    }
    
    return days;
  };

  const getTasksForDate = (date: Date | null) => {
    if (!date) return [];
    return tasks.filter(task => {
      const taskDate = new Date(task.scheduledDate);
      return taskDate.toDateString() === date.toDateString();
    });
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentDate);
    newDate.setMonth(newDate.getMonth() + (direction === 'next' ? 1 : -1));
    setCurrentDate(newDate);
  };

  const monthDays = getDaysInMonth(currentDate);
  const weekDays = [
    t('weekday.sunday'),
    t('weekday.monday'),
    t('weekday.tuesday'),
    t('weekday.wednesday'),
    t('weekday.thursday'),
    t('weekday.friday'),
    t('weekday.saturday')
  ];

  return (
    <Paper sx={{ p: 3 }}>
      {/* Calendar Header */}
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
        <Stack direction="row" alignItems="center" spacing={2}>
          <IconButton onClick={() => navigateMonth('prev')}>
            <ChevronLeft />
          </IconButton>
          <Typography variant="h5" sx={{ fontWeight: 600, minWidth: 200 }}>
            {currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </Typography>
          <IconButton onClick={() => navigateMonth('next')}>
            <ChevronRight />
          </IconButton>
        </Stack>

        <Stack direction="row" spacing={1} alignItems="center">
          <Button
            variant={viewMode === 'month' ? 'contained' : 'outlined'}
            onClick={() => onViewModeChange('month')}
            size="small"
          >
            {t('calendar.month')}
          </Button>
          <Button
            variant={viewMode === 'week' ? 'contained' : 'outlined'}
            onClick={() => onViewModeChange('week')}
            size="small"
          >
            {t('calendar.week')}
          </Button>
          
          <Button startIcon={<Search />} variant="outlined" size="small">
            {t('calendar.searchEmployees')}
          </Button>
          <Button startIcon={<FilterList />} variant="outlined" size="small">
            {t('calendar.roll')}
          </Button>
          <Button startIcon={<Add />} variant="contained" onClick={onTaskCreate}>
            {t('calendar.addTask')}
          </Button>
        </Stack>
      </Stack>

      {/* Calendar Grid */}
      <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
        {/* Week day headers */}
        <Stack direction="row">
          {weekDays.map(day => (
            <Box
              key={day}
              sx={{
                flex: 1,
                p: 1,
                textAlign: 'center',
                borderRight: '1px solid',
                borderColor: 'divider',
                backgroundColor: (theme) => theme.palette.mode === 'dark' ? 'grey.800' : 'grey.50',
                '&:last-child': { borderRight: 'none' }
              }}
            >
              <Typography variant="body2" fontWeight={600}>
                {day}
              </Typography>
            </Box>
          ))}
        </Stack>

        {/* Calendar days */}
        <Box sx={{ display: 'flex', flexWrap: 'wrap' }}>
          {monthDays.map((date, index) => {
            const dayTasks = getTasksForDate(date);
            const isToday = date && date.toDateString() === new Date().toDateString();
            const isSelected = date && date.toDateString() === selectedDate.toDateString();

            return (
              <Box
                key={index}
                onClick={() => date && onDateSelect(date)}
                sx={{
                  width: '14.28%', // 100% / 7 days
                  minHeight: 120,
                  p: 1,
                  borderRight: '1px solid',
                  borderBottom: '1px solid',
                  borderColor: 'divider',
                  cursor: date ? 'pointer' : 'default',
                  backgroundColor: isSelected ? 'primary.light' : 'background.paper',
                  '&:hover': {
                    backgroundColor: date ? (theme) => theme.palette.mode === 'dark' ? 'grey.800' : 'grey.50' : 'transparent'
                  },
                  '&:nth-of-type(7n)': { borderRight: 'none' }
                }}
              >
                {date && (
                  <>
                    <Typography
                      variant="body2"
                      sx={{
                        fontWeight: isToday ? 700 : 600,
                        mb: 1,
                        backgroundColor: isToday ? 'primary.main' : 'transparent',
                        borderRadius: isToday ? '50%' : 0,
                        width: isToday ? 24 : 'auto',
                        height: isToday ? 24 : 'auto',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: isToday ? 'primary.contrastText' : (theme) => theme.palette.mode === 'dark' ? '#FFFFFF' : '#000000'
                      }}
                    >
                      {date.getDate()}
                    </Typography>
                    
                    {/* Task indicators */}
                    <Stack spacing={0.5}>
                      {dayTasks.slice(0, 3).map(task => (
                        <Tooltip key={task.id} title={task.title}>
                          <Box
                            onClick={(e) => { e.stopPropagation(); onTaskClick && onTaskClick(task); }}
                            sx={{
                              width: 10,
                              height: 10,
                              borderRadius: '50%',
                              cursor: 'pointer',
                              backgroundColor: task.isUrgent ? 'error.main' :
                                             task.status === 'completed' ? 'success.main' :
                                             task.status === 'in_progress' ? 'info.main' : 'warning.main'
                            }}
                          />
                        </Tooltip>
                      ))}
                      {dayTasks.length > 3 && (
                        <Typography variant="caption" color="text.secondary">
                          +{dayTasks.length - 3} {t('calendar.more')}
                        </Typography>
                      )}
                    </Stack>
                  </>
                )}
              </Box>
            );
          })}
        </Box>
      </Box>

      {/* Legend */}
      <Stack direction="row" spacing={2} mt={2} alignItems="center">
        <Typography variant="body2" fontWeight={600}>
          {t('calendar.legend')}
        </Typography>
        <Stack direction="row" spacing={1}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Box sx={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: 'success.main' }} />
            <Typography variant="caption">{t('calendar.completedToTime')}</Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Box sx={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: 'info.main' }} />
            <Typography variant="caption">{t('calendar.completedWithDelay')}</Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Box sx={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: 'error.main' }} />
            <Typography variant="caption">{t('calendar.urgent')}</Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Box sx={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: 'warning.main' }} />
            <Typography variant="caption">{t('calendar.oneOffTasks')}</Typography>
          </Box>
        </Stack>
      </Stack>
    </Paper>
  );
};

export default CalendarView;
