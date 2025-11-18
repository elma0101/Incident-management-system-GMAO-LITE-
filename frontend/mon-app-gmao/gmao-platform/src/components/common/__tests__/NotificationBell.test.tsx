import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import NotificationBell from '../NotificationBell';
import { NotificationProvider } from '../../../contexts/NotificationContext';
import { ThemeProvider, createTheme } from '@mui/material/styles';

// Mock socket.io-client
jest.mock('socket.io-client', () => ({
  io: jest.fn(() => ({
    on: jest.fn(),
    off: jest.fn(),
    connect: jest.fn(),
    disconnect: jest.fn(),
    connected: false
  }))
}));

const theme = createTheme();

const MockProviders: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ThemeProvider theme={theme}>
    <NotificationProvider>
      {children}
    </NotificationProvider>
  </ThemeProvider>
);

describe('NotificationBell', () => {
  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
  });

  it('renders notification bell icon', () => {
    render(
      <MockProviders>
        <NotificationBell />
      </MockProviders>
    );

    const bellIcon = screen.getByRole('button');
    expect(bellIcon).toBeInTheDocument();
  });

  it('shows badge with unread count when there are notifications', async () => {
    // Mock localStorage with notifications
    const mockNotifications = [
      {
        id: '1',
        event: 'work_order.assigned',
        category: 'work_order',
        priority: 'high',
        title: 'New Work Order',
        message: 'You have been assigned a new work order',
        timestamp: new Date().toISOString(),
        data: {},
        read: false
      }
    ];
    localStorage.setItem('notification_messages', JSON.stringify(mockNotifications));

    render(
      <MockProviders>
        <NotificationBell />
      </MockProviders>
    );

    await waitFor(() => {
      const badge = screen.getByText('1');
      expect(badge).toBeInTheDocument();
    });
  });

  it('opens notification panel when clicked', async () => {
    render(
      <MockProviders>
        <NotificationBell />
      </MockProviders>
    );

    const bellButton = screen.getByRole('button');
    fireEvent.click(bellButton);

    await waitFor(() => {
      expect(screen.getByText('Notifications')).toBeInTheDocument();
    });
  });

  it('shows correct tooltip text based on notification count', () => {
    render(
      <MockProviders>
        <NotificationBell />
      </MockProviders>
    );

    const bellButton = screen.getByRole('button');
    fireEvent.mouseOver(bellButton);

    expect(screen.getByText('No new notifications')).toBeInTheDocument();
  });

  it('shows disconnected state when not connected', () => {
    render(
      <MockProviders>
        <NotificationBell />
      </MockProviders>
    );

    const bellButton = screen.getByRole('button');
    fireEvent.mouseOver(bellButton);

    expect(screen.getByText('Notifications disconnected')).toBeInTheDocument();
  });

  it('applies correct size and color props', () => {
    render(
      <MockProviders>
        <NotificationBell size="large" color="primary" />
      </MockProviders>
    );

    const bellButton = screen.getByRole('button');
    expect(bellButton).toHaveClass('MuiIconButton-sizeLarge');
    expect(bellButton).toHaveClass('MuiIconButton-colorPrimary');
  });
});