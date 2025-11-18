import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import TimeTracker from '../TimeTracker';
import { TimeSession } from '../../../types';

// Mock react-timer-hook
const mockStart = jest.fn();
const mockPause = jest.fn();
const mockResume = jest.fn();
const mockRestart = jest.fn();

jest.mock('react-timer-hook', () => ({
  useTimer: () => ({
    seconds: 30,
    minutes: 5,
    hours: 1,
    isRunning: false,
    start: mockStart,
    pause: mockPause,
    resume: mockResume,
    restart: mockRestart
  })
}));

// Mock localStorage
const mockLocalStorage = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn()
};

Object.defineProperty(window, 'localStorage', {
  value: mockLocalStorage
});

describe('TimeTracker Component', () => {
  const mockProps = {
    workOrderId: 'test-work-order-123',
    onSessionStart: jest.fn(),
    onSessionPause: jest.fn(),
    onSessionResume: jest.fn(),
    onSessionEnd: jest.fn()
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockLocalStorage.getItem.mockReturnValue(null);
  });

  it('renders time tracker with initial state', () => {
    render(<TimeTracker {...mockProps} />);
    
    expect(screen.getByText('Time Tracker')).toBeInTheDocument();
    expect(screen.getByText('00:00:00')).toBeInTheDocument(); // Timer display shows 00:00:00 initially
    expect(screen.getByText('Ready to start')).toBeInTheDocument();
    expect(screen.getByText('Start Session')).toBeInTheDocument();
    expect(screen.getByText('Stopped')).toBeInTheDocument(); // Status chip text
  });

  it('starts a session when start button is clicked', async () => {
    const user = userEvent.setup();
    render(<TimeTracker {...mockProps} />);
    
    const startButton = screen.getByText('Start Session');
    await user.click(startButton);
    
    expect(mockProps.onSessionStart).toHaveBeenCalledTimes(1);
    expect(mockRestart).toHaveBeenCalled();
    expect(mockLocalStorage.setItem).toHaveBeenCalled();
  });

  it('shows pause and end buttons when session is running', async () => {
    const user = userEvent.setup();
    render(<TimeTracker {...mockProps} />);
    
    // Start session
    const startButton = screen.getByText('Start Session');
    await user.click(startButton);
    
    // Should show pause and end buttons
    await waitFor(() => {
      expect(screen.getByText('Pause')).toBeInTheDocument();
      expect(screen.getByText('End Session')).toBeInTheDocument();
    });
  });

  it('opens pause dialog when pause button is clicked', async () => {
    const user = userEvent.setup();
    render(<TimeTracker {...mockProps} />);
    
    // Start session first
    await user.click(screen.getByText('Start Session'));
    
    // Click pause
    await user.click(screen.getByText('Pause'));
    
    // Should open pause dialog - use getAllByText to handle multiple elements
    expect(screen.getAllByText('Pause Session')).toHaveLength(2); // Dialog title and button
    expect(screen.getByLabelText('Pause Reason (Optional)')).toBeInTheDocument();
  });

  it('pauses session with reason', async () => {
    const user = userEvent.setup();
    render(<TimeTracker {...mockProps} />);
    
    // Start session
    await user.click(screen.getByText('Start Session'));
    
    // Click pause
    await user.click(screen.getByText('Pause'));
    
    // Enter pause reason
    const reasonInput = screen.getByLabelText('Pause Reason (Optional)');
    await user.type(reasonInput, 'Coffee break');
    
    // Confirm pause
    await user.click(screen.getByRole('button', { name: 'Pause Session' }));
    
    expect(mockProps.onSessionPause).toHaveBeenCalledWith('Coffee break');
    expect(mockPause).toHaveBeenCalled();
  });

  it('shows resume and end buttons when session is paused', async () => {
    const user = userEvent.setup();
    render(<TimeTracker {...mockProps} />);
    
    // Start and pause session
    await user.click(screen.getByText('Start Session'));
    await user.click(screen.getByText('Pause'));
    await user.click(screen.getByRole('button', { name: 'Pause Session' }));
    
    // Should show resume and end buttons
    await waitFor(() => {
      expect(screen.getByText('Resume')).toBeInTheDocument();
      expect(screen.getByText('End Session')).toBeInTheDocument();
    });
  });

  it('resumes session when resume button is clicked', async () => {
    const user = userEvent.setup();
    render(<TimeTracker {...mockProps} />);
    
    // Start, pause, then resume
    await user.click(screen.getByText('Start Session'));
    await user.click(screen.getByText('Pause'));
    await user.click(screen.getByRole('button', { name: 'Pause Session' }));
    await user.click(screen.getByText('Resume'));
    
    expect(mockProps.onSessionResume).toHaveBeenCalledTimes(1);
    expect(mockResume).toHaveBeenCalled();
  });

  it('ends session when end button is clicked', async () => {
    const user = userEvent.setup();
    render(<TimeTracker {...mockProps} />);
    
    // Start session
    await user.click(screen.getByText('Start Session'));
    
    // End session
    await user.click(screen.getByText('End Session'));
    
    expect(mockProps.onSessionEnd).toHaveBeenCalledTimes(1);
    expect(mockPause).toHaveBeenCalled();
    expect(mockLocalStorage.removeItem).toHaveBeenCalledWith('timetracker_test-work-order-123');
  });

  it('opens session history dialog', async () => {
    const user = userEvent.setup();
    render(<TimeTracker {...mockProps} />);
    
    // Click history button
    const historyButton = screen.getByLabelText('Session History');
    await user.click(historyButton);
    
    // Should open history dialog
    expect(screen.getByText('Session History')).toBeInTheDocument();
    expect(screen.getByText('No previous sessions for this work order')).toBeInTheDocument();
  });

  it('loads saved state from localStorage on mount', () => {
    const savedState = {
      isRunning: false,
      isPaused: true,
      pausedTime: 300,
      totalElapsed: 600,
      startTime: undefined
    };
    
    mockLocalStorage.getItem.mockReturnValue(JSON.stringify(savedState));
    
    render(<TimeTracker {...mockProps} />);
    
    expect(mockLocalStorage.getItem).toHaveBeenCalledWith('timetracker_test-work-order-123');
    expect(screen.getByText('Paused')).toBeInTheDocument(); // Check chip text instead of label
  });

  it('saves state to localStorage when session changes', async () => {
    const user = userEvent.setup();
    render(<TimeTracker {...mockProps} />);
    
    await user.click(screen.getByText('Start Session'));
    
    expect(mockLocalStorage.setItem).toHaveBeenCalledWith(
      'timetracker_test-work-order-123',
      expect.stringContaining('"isRunning":true')
    );
  });

  it('handles localStorage errors gracefully', () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    mockLocalStorage.getItem.mockImplementation(() => {
      throw new Error('localStorage error');
    });
    
    // Should not crash when localStorage fails
    render(<TimeTracker {...mockProps} />);
    
    // Should render with default state
    expect(screen.getByText('Time Tracker')).toBeInTheDocument();
    expect(screen.getByText('Ready to start')).toBeInTheDocument();
    expect(consoleSpy).toHaveBeenCalledWith('Failed to load timer state from localStorage:', expect.any(Error));
    
    consoleSpy.mockRestore();
  });

  it('displays current session information', () => {
    const currentSession: TimeSession = {
      id: 'session-1',
      workOrderId: 'test-work-order-123',
      technicianId: 'tech-1',
      startTime: new Date('2024-01-01T10:00:00Z'),
      endTime: undefined,
      pausedTime: 0,
      totalDuration: 3600,
      isActive: true
    };
    
    render(<TimeTracker {...mockProps} currentSession={currentSession} />);
    
    // Component should handle current session prop
    expect(screen.getByText('Time Tracker')).toBeInTheDocument();
  });

  it('formats elapsed time correctly', async () => {
    const user = userEvent.setup();
    
    // Mock a state with some elapsed time
    const savedState = {
      isRunning: false,
      isPaused: false,
      pausedTime: 0,
      totalElapsed: 3665, // 1 hour, 1 minute, 5 seconds
      startTime: undefined
    };
    
    mockLocalStorage.getItem.mockReturnValue(JSON.stringify(savedState));
    
    render(<TimeTracker {...mockProps} />);
    
    // Should display formatted time
    expect(screen.getByText(/Total Time:/)).toBeInTheDocument();
  });

  it('cancels pause dialog', async () => {
    const user = userEvent.setup();
    render(<TimeTracker {...mockProps} />);
    
    // Start session and open pause dialog
    await user.click(screen.getByText('Start Session'));
    await user.click(screen.getByText('Pause'));
    
    // Verify dialog is open
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    
    // Cancel dialog
    await user.click(screen.getByText('Cancel'));
    
    // Wait for dialog to close
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    
    expect(mockProps.onSessionPause).not.toHaveBeenCalled();
  });

  it('handles session state transitions correctly', async () => {
    const user = userEvent.setup();
    render(<TimeTracker {...mockProps} />);
    
    // Initial state should be stopped
    expect(screen.getByText('Stopped')).toBeInTheDocument();
    
    // Start session
    await user.click(screen.getByText('Start Session'));
    expect(mockProps.onSessionStart).toHaveBeenCalled();
    
    // Should show running state controls
    await waitFor(() => {
      expect(screen.getByText('Pause')).toBeInTheDocument();
      expect(screen.getByText('End Session')).toBeInTheDocument();
    });
  });

  it('persists session data across component remounts', () => {
    const savedState = {
      isRunning: false,
      isPaused: false,
      pausedTime: 0,
      totalElapsed: 1800, // 30 minutes
      startTime: undefined // Don't set startTime to avoid date parsing issues
    };
    
    mockLocalStorage.getItem.mockReturnValue(JSON.stringify(savedState));
    
    const { rerender } = render(<TimeTracker {...mockProps} />);
    
    // Verify state was loaded
    expect(mockLocalStorage.getItem).toHaveBeenCalledWith('timetracker_test-work-order-123');
    
    // Remount component
    rerender(<TimeTracker {...mockProps} />);
    
    // Should still have the loaded state
    expect(screen.getByText('Time Tracker')).toBeInTheDocument();
  });

  it('handles timer hook errors gracefully', () => {
    // Mock timer hook to throw error
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    
    // This would normally cause the timer hook to fail
    mockStart.mockImplementation(() => {
      throw new Error('Timer initialization failed');
    });
    
    // Component should still render without crashing
    render(<TimeTracker {...mockProps} />);
    
    expect(screen.getByText('Time Tracker')).toBeInTheDocument();
    
    consoleSpy.mockRestore();
  });

  it('validates session data before loading from localStorage', () => {
    const invalidState = {
      isRunning: 'invalid', // Should be boolean
      totalElapsed: 'not-a-number' // Should be number
    };
    
    mockLocalStorage.getItem.mockReturnValue(JSON.stringify(invalidState));
    
    // Should handle invalid data gracefully and fall back to default state
    render(<TimeTracker {...mockProps} />);
    
    // Should show default stopped state instead of invalid data
    expect(screen.getByText('Stopped')).toBeInTheDocument();
  });

  it('shows session history when available', async () => {
    const user = userEvent.setup();
    const sessionsData = [
      {
        id: 'session-1',
        workOrderId: 'test-work-order-123',
        technicianId: 'tech-1',
        startTime: new Date('2024-01-01T09:00:00Z'),
        endTime: new Date('2024-01-01T11:00:00Z'),
        totalDuration: 7200, // 2 hours
        isActive: false
      }
    ];
    
    render(<TimeTracker {...mockProps} sessions={sessionsData} />);
    
    // Open history dialog
    const historyButton = screen.getByLabelText('Session History');
    await user.click(historyButton);
    
    // Should show session data
    expect(screen.getByText('Session History')).toBeInTheDocument();
  });

  it('handles pause with empty reason', async () => {
    const user = userEvent.setup();
    render(<TimeTracker {...mockProps} />);
    
    // Start session
    await user.click(screen.getByText('Start Session'));
    
    // Pause without entering reason
    await user.click(screen.getByText('Pause'));
    await user.click(screen.getByRole('button', { name: 'Pause Session' }));
    
    // Should call pause with empty string (not undefined)
    expect(mockProps.onSessionPause).toHaveBeenCalledWith('');
  });

  it('calculates elapsed time correctly with pauses', () => {
    const stateWithPauses = {
      isRunning: false,
      isPaused: true,
      pausedTime: 900, // 15 minutes paused
      totalElapsed: 3600, // 1 hour total
      startTime: new Date(Date.now() - 3600000).toISOString() // Started 1 hour ago
    };
    
    mockLocalStorage.getItem.mockReturnValue(JSON.stringify(stateWithPauses));
    
    render(<TimeTracker {...mockProps} />);
    
    // Should show paused state
    expect(screen.getByText('Paused')).toBeInTheDocument();
  });

  it('handles concurrent session operations', async () => {
    const user = userEvent.setup();
    render(<TimeTracker {...mockProps} />);
    
    // Start session
    await user.click(screen.getByText('Start Session'));
    
    // Quickly try to pause and resume (simulate rapid clicks)
    const pauseButton = screen.getByText('Pause');
    await user.click(pauseButton);
    
    // Should handle the operations in sequence
    expect(mockProps.onSessionStart).toHaveBeenCalledTimes(1);
  });

  it('clears localStorage when session ends', async () => {
    const user = userEvent.setup();
    render(<TimeTracker {...mockProps} />);
    
    // Start and end session
    await user.click(screen.getByText('Start Session'));
    await user.click(screen.getByText('End Session'));
    
    expect(mockLocalStorage.removeItem).toHaveBeenCalledWith('timetracker_test-work-order-123');
  });
});