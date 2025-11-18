import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Button,
  Typography,
  Paper,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Chip,
  Stack,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  PlayArrow,
  Pause,
  Stop,
  History,
  AccessTime
} from '@mui/icons-material';
import { useTimer } from 'react-timer-hook';
import { format, formatDuration, intervalToDuration } from 'date-fns';
import { TimeSession } from '../../types';

interface TimeTrackerProps {
  workOrderId: string;
  currentSession?: TimeSession;
  onSessionStart: () => void;
  onSessionPause: (reason?: string) => void;
  onSessionResume: () => void;
  onSessionEnd: () => void;
}

interface TimerState {
  isRunning: boolean;
  isPaused: boolean;
  startTime?: Date;
  pausedTime: number;
  totalElapsed: number;
}

const STORAGE_KEY_PREFIX = 'timetracker_';

export const TimeTracker: React.FC<TimeTrackerProps> = ({
  workOrderId,
  currentSession,
  onSessionStart,
  onSessionPause,
  onSessionResume,
  onSessionEnd
}) => {
  const [timerState, setTimerState] = useState<TimerState>({
    isRunning: false,
    isPaused: false,
    pausedTime: 0,
    totalElapsed: 0
  });
  
  const [pauseDialogOpen, setPauseDialogOpen] = useState(false);
  const [pauseReason, setPauseReason] = useState('');
  const [sessionHistory, setSessionHistory] = useState<TimeSession[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  // Create timer with initial expiry time (will be updated when starting)
  const expiryTimestamp = new Date();
  expiryTimestamp.setSeconds(expiryTimestamp.getSeconds() + 3600); // 1 hour default

  const {
    seconds,
    minutes,
    hours,
    isRunning: timerIsRunning,
    start: startTimer,
    pause: pauseTimer,
    resume: resumeTimer,
    restart: restartTimer
  } = useTimer({
    expiryTimestamp,
    onExpire: () => {
      // Timer expired (after 1 hour), but we continue tracking
      console.log('Timer expired, but session continues');
    },
    autoStart: false
  });

  // Load session state from localStorage on component mount
  useEffect(() => {
    try {
      const savedState = localStorage.getItem(`${STORAGE_KEY_PREFIX}${workOrderId}`);
      if (savedState) {
        const parsed = JSON.parse(savedState);
        setTimerState(parsed);
        
        // If there was an active session, restore the timer
        if (parsed.isRunning && parsed.startTime) {
          const now = new Date();
          const startTime = new Date(parsed.startTime);
          const elapsed = Math.floor((now.getTime() - startTime.getTime()) / 1000);
          
          // Restart timer with remaining time (up to 1 hour display)
          const newExpiry = new Date();
          newExpiry.setSeconds(newExpiry.getSeconds() + 3600);
          restartTimer(newExpiry, true);
        }
      }
    } catch (error) {
      console.error('Failed to load timer state from localStorage:', error);
      // Continue with default state if localStorage fails
    }
  }, [workOrderId, restartTimer]);

  // Save session state to localStorage whenever it changes
  const saveTimerState = useCallback((state: TimerState) => {
    try {
      localStorage.setItem(`${STORAGE_KEY_PREFIX}${workOrderId}`, JSON.stringify(state));
    } catch (error) {
      console.error('Failed to save timer state to localStorage:', error);
      // Continue without localStorage if it fails
    }
  }, [workOrderId]);

  // Calculate total elapsed time including previous sessions
  const calculateTotalElapsed = useCallback(() => {
    let total = timerState.totalElapsed;
    
    if (timerState.isRunning && timerState.startTime) {
      const now = new Date();
      const currentSessionTime = Math.floor((now.getTime() - timerState.startTime.getTime()) / 1000);
      total += currentSessionTime;
    }
    
    return total;
  }, [timerState]);

  // Format elapsed time for display
  const formatElapsedTime = (totalSeconds: number): string => {
    const duration = intervalToDuration({ start: 0, end: totalSeconds * 1000 });
    return formatDuration(duration, { format: ['hours', 'minutes', 'seconds'] });
  };

  // Handle start session
  const handleStart = () => {
    const now = new Date();
    const newState: TimerState = {
      isRunning: true,
      isPaused: false,
      startTime: now,
      pausedTime: timerState.pausedTime,
      totalElapsed: timerState.totalElapsed
    };
    
    setTimerState(newState);
    saveTimerState(newState);
    
    // Start the visual timer
    const expiryTime = new Date();
    expiryTime.setSeconds(expiryTime.getSeconds() + 3600);
    restartTimer(expiryTime, true);
    
    onSessionStart();
  };

  // Handle pause session
  const handlePause = () => {
    setPauseDialogOpen(true);
  };

  // Confirm pause with reason
  const confirmPause = () => {
    if (timerState.startTime) {
      const now = new Date();
      const sessionTime = Math.floor((now.getTime() - timerState.startTime.getTime()) / 1000);
      
      const newState: TimerState = {
        isRunning: false,
        isPaused: true,
        pausedTime: timerState.pausedTime + sessionTime,
        totalElapsed: timerState.totalElapsed + sessionTime,
        startTime: undefined
      };
      
      setTimerState(newState);
      saveTimerState(newState);
      pauseTimer();
      
      onSessionPause(pauseReason);
      setPauseDialogOpen(false);
      setPauseReason('');
    }
  };

  // Handle resume session
  const handleResume = () => {
    const now = new Date();
    const newState: TimerState = {
      isRunning: true,
      isPaused: false,
      startTime: now,
      pausedTime: timerState.pausedTime,
      totalElapsed: timerState.totalElapsed
    };
    
    setTimerState(newState);
    saveTimerState(newState);
    resumeTimer();
    
    onSessionResume();
  };

  // Handle end session
  const handleEnd = () => {
    let finalElapsed = timerState.totalElapsed;
    
    if (timerState.isRunning && timerState.startTime) {
      const now = new Date();
      const currentSessionTime = Math.floor((now.getTime() - timerState.startTime.getTime()) / 1000);
      finalElapsed += currentSessionTime;
    }
    
    const newState: TimerState = {
      isRunning: false,
      isPaused: false,
      pausedTime: 0,
      totalElapsed: 0,
      startTime: undefined
    };
    
    setTimerState(newState);
    saveTimerState(newState);
    pauseTimer();
    
    // Clear localStorage for this work order
    try {
      localStorage.removeItem(`${STORAGE_KEY_PREFIX}${workOrderId}`);
    } catch (error) {
      console.error('Failed to remove timer state from localStorage:', error);
    }
    
    onSessionEnd();
  };

  // Get current display time
  const getDisplayTime = () => {
    if (timerState.isRunning) {
      // Show live timer
      return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    } else {
      // Show total elapsed time
      const totalSeconds = calculateTotalElapsed();
      const h = Math.floor(totalSeconds / 3600);
      const m = Math.floor((totalSeconds % 3600) / 60);
      const s = totalSeconds % 60;
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
  };

  // Get status chip
  const getStatusChip = () => {
    if (timerState.isRunning) {
      return <Chip label="Running" color="success" size="small" />;
    } else if (timerState.isPaused) {
      return <Chip label="Paused" color="warning" size="small" />;
    } else {
      return <Chip label="Stopped" color="default" size="small" />;
    }
  };

  return (
    <Paper elevation={2} sx={{ p: 3, mb: 2 }}>
      <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
        <Typography variant="h6" display="flex" alignItems="center" gap={1}>
          <AccessTime />
          Time Tracker
        </Typography>
        <Box display="flex" alignItems="center" gap={1}>
          {getStatusChip()}
          <Tooltip title="Session History">
            <IconButton onClick={() => setShowHistory(true)} size="small">
              <History />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* Timer Display */}
      <Box textAlign="center" mb={3}>
        <Typography 
          variant="h2" 
          component="div" 
          sx={{ 
            fontFamily: 'monospace',
            fontWeight: 'bold',
            color: timerState.isRunning ? 'success.main' : 'text.primary'
          }}
        >
          {getDisplayTime()}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {timerState.isRunning ? 'Session in progress' : 
           timerState.isPaused ? 'Session paused' : 'Ready to start'}
        </Typography>
      </Box>

      {/* Control Buttons */}
      <Stack direction="row" spacing={2} justifyContent="center">
        {!timerState.isRunning && !timerState.isPaused && (
          <Button
            variant="contained"
            color="success"
            startIcon={<PlayArrow />}
            onClick={handleStart}
            size="large"
          >
            Start Session
          </Button>
        )}
        
        {timerState.isRunning && (
          <>
            <Button
              variant="contained"
              color="warning"
              startIcon={<Pause />}
              onClick={handlePause}
              size="large"
            >
              Pause
            </Button>
            <Button
              variant="contained"
              color="error"
              startIcon={<Stop />}
              onClick={handleEnd}
              size="large"
            >
              End Session
            </Button>
          </>
        )}
        
        {timerState.isPaused && (
          <>
            <Button
              variant="contained"
              color="success"
              startIcon={<PlayArrow />}
              onClick={handleResume}
              size="large"
            >
              Resume
            </Button>
            <Button
              variant="contained"
              color="error"
              startIcon={<Stop />}
              onClick={handleEnd}
              size="large"
            >
              End Session
            </Button>
          </>
        )}
      </Stack>

      {/* Session Info */}
      {(timerState.totalElapsed > 0 || timerState.pausedTime > 0) && (
        <Box mt={2} p={2} bgcolor="grey.50" borderRadius={1}>
          <Typography variant="body2" color="text.secondary">
            Total Time: {formatElapsedTime(calculateTotalElapsed())}
          </Typography>
          {timerState.pausedTime > 0 && (
            <Typography variant="body2" color="text.secondary">
              Paused Time: {formatElapsedTime(timerState.pausedTime)}
            </Typography>
          )}
        </Box>
      )}

      {/* Pause Reason Dialog */}
      <Dialog open={pauseDialogOpen} onClose={() => setPauseDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Pause Session</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Pause Reason (Optional)"
            fullWidth
            variant="outlined"
            value={pauseReason}
            onChange={(e) => setPauseReason(e.target.value)}
            placeholder="e.g., Break, Waiting for parts, Meeting..."
            multiline
            rows={2}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPauseDialogOpen(false)}>Cancel</Button>
          <Button onClick={confirmPause} variant="contained" color="warning">
            Pause Session
          </Button>
        </DialogActions>
      </Dialog>

      {/* Session History Dialog */}
      <Dialog open={showHistory} onClose={() => setShowHistory(false)} maxWidth="md" fullWidth>
        <DialogTitle>Session History</DialogTitle>
        <DialogContent>
          {sessionHistory.length === 0 ? (
            <Typography color="text.secondary" textAlign="center" py={4}>
              No previous sessions for this work order
            </Typography>
          ) : (
            <Stack spacing={2}>
              {sessionHistory.map((session) => (
                <Paper key={session.id} variant="outlined" sx={{ p: 2 }}>
                  <Box display="flex" justifyContent="space-between" alignItems="center">
                    <Box>
                      <Typography variant="body2">
                        {format(session.startTime, 'MMM dd, yyyy HH:mm')} - 
                        {session.endTime ? format(session.endTime, 'HH:mm') : 'Ongoing'}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Duration: {formatElapsedTime(session.totalDuration)}
                      </Typography>
                      {session.pauseReason && (
                        <Typography variant="body2" color="text.secondary">
                          Pause Reason: {session.pauseReason}
                        </Typography>
                      )}
                    </Box>
                    <Chip 
                      label={session.isActive ? 'Active' : 'Completed'} 
                      color={session.isActive ? 'success' : 'default'}
                      size="small"
                    />
                  </Box>
                </Paper>
              ))}
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowHistory(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
};

export default TimeTracker;