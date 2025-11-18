import React, { useState } from 'react';
import { Box, Typography, Paper } from '@mui/material';
import TimeTracker from '../TimeTracker';
import { TimeSession } from '../../../types';

/**
 * Demo component showing how to use the TimeTracker component
 * This demonstrates the integration with work order management
 */
export const TimeTrackerDemo: React.FC = () => {
  const [sessions, setSessions] = useState<TimeSession[]>([]);
  const [currentSession, setCurrentSession] = useState<TimeSession | undefined>();

  const handleSessionStart = () => {
    const newSession: TimeSession = {
      id: `session-${Date.now()}`,
      workOrderId: 'demo-work-order',
      technicianId: 'tech-123',
      startTime: new Date(),
      totalDuration: 0,
      isActive: true,
      pausedTime: 0
    };
    
    setCurrentSession(newSession);
    console.log('Session started:', newSession);
  };

  const handleSessionPause = (reason?: string) => {
    if (currentSession) {
      const updatedSession = {
        ...currentSession,
        pauseReason: reason,
        isActive: false
      };
      setCurrentSession(updatedSession);
      console.log('Session paused:', updatedSession);
    }
  };

  const handleSessionResume = () => {
    if (currentSession) {
      const updatedSession = {
        ...currentSession,
        isActive: true
      };
      setCurrentSession(updatedSession);
      console.log('Session resumed:', updatedSession);
    }
  };

  const handleSessionEnd = () => {
    if (currentSession) {
      const endedSession = {
        ...currentSession,
        endTime: new Date(),
        isActive: false
      };
      
      setSessions(prev => [...prev, endedSession]);
      setCurrentSession(undefined);
      console.log('Session ended:', endedSession);
    }
  };

  return (
    <Box p={3}>
      <Typography variant="h4" gutterBottom>
        TimeTracker Component Demo
      </Typography>
      
      <Typography variant="body1" paragraph>
        This demo shows the TimeTracker component in action. It includes:
      </Typography>
      
      <ul>
        <li>Start/Stop/Pause functionality with visual timer</li>
        <li>Pause reason capture</li>
        <li>Session management with automatic time calculation</li>
        <li>Local storage backup for session persistence</li>
        <li>Visual timer display with elapsed time formatting</li>
      </ul>

      <Paper elevation={1} sx={{ p: 2, mt: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Work Order: Demo Work Order #123
        </Typography>
        
        <TimeTracker
          workOrderId="demo-work-order"
          currentSession={currentSession}
          onSessionStart={handleSessionStart}
          onSessionPause={handleSessionPause}
          onSessionResume={handleSessionResume}
          onSessionEnd={handleSessionEnd}
        />
      </Paper>

      {sessions.length > 0 && (
        <Paper elevation={1} sx={{ p: 2 }}>
          <Typography variant="h6" gutterBottom>
            Completed Sessions ({sessions.length})
          </Typography>
          {sessions.map((session) => (
            <Box key={session.id} sx={{ mb: 1, p: 1, bgcolor: 'grey.50', borderRadius: 1 }}>
              <Typography variant="body2">
                Session {session.id} - Duration: {session.totalDuration}s
              </Typography>
              {session.pauseReason && (
                <Typography variant="body2" color="text.secondary">
                  Pause reason: {session.pauseReason}
                </Typography>
              )}
            </Box>
          ))}
        </Paper>
      )}
    </Box>
  );
};

export default TimeTrackerDemo;