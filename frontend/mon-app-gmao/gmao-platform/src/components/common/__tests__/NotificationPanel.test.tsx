import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import NotificationPanel from '../NotificationPanel';
import { NotificationProvider, NotificationCategory, NotificationPriority } from '../../../contexts/NotificationContext';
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

const mockNotifications = [
  {
    id: '1',
    event: 'work_order.assigned',
    category: NotificationCategory.WORK_ORDER,
    priority: NotificationPriority.HIGH,
    title: 'New Work Order Assigned',
    message: 'You have been assigned work order for Equipment A',
    timestamp: new Date().toISOString(),
    data: { workOrderId: 'WO-001', equipment: 'Equipment A' },
    read: false
  },
  {
    id: '2',
    event: 'work_order.completed',
    category: NotificationCategory.WORK_ORDER,
    priority: NotificationPriority.MEDIUM,
    title: 'Work Order Completed',
    message: 'Work order for Equipment B has been completed',
    timestamp: new Date().toISOString(),
    data: { workOrderId: 'WO-002', equipment: 'Equipment B' },
    read: true
  }
];

describe('NotificationPanel', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders notification panel when open', () => {
    render(
      <MockProviders>
        <NotificationPanel open={true} onClose={jest.fn()} />
      </MockProviders>
    );

    expect(screen.getByText('Notifications')).toBeInTheDocument();
  });

  it('does not render when closed', () => {
    render(
      <MockProviders>
        <NotificationPanel open={false} onClose={jest.fn()} />
      </MockProviders>
    );

    expect(screen.queryByText('Notifications')).not.toBeInTheDocument();
  });

  it('displays connection status', () => {
    render(
      <MockProviders>
        <NotificationPanel open={true} onClose={jest.fn()} />
      </MockProviders>
    );

    expect(screen.getByText('Disconnected')).toBeInTheDocument();
  });

  it('shows no notifications message when empty', () => {
    render(
      <MockProviders>
        <NotificationPanel open={true} onClose={jest.fn()} />
      </MockProviders>
    );

    expect(screen.getByText('No notifications')).toBeInTheDocument();
  });

  it('displays notifications when available', async () => {
    localStorage.setItem('notification_messages', JSON.stringify(mockNotifications));

    render(
      <MockProviders>
        <NotificationPanel open={true} onClose={jest.fn()} />
      </MockProviders>
    );

    await waitFor(() => {
      expect(screen.getByText('New Work Order Assigned')).toBeInTheDocument();
      expect(screen.getByText('Work Order Completed')).toBeInTheDocument();
    });
  });

  it('shows correct unread count', async () => {
    localStorage.setItem('notification_messages', JSON.stringify(mockNotifications));

    render(
      <MockProviders>
        <NotificationPanel open={true} onClose={jest.fn()} />
      </MockProviders>
    );

    await waitFor(() => {
      const badge = screen.getByText('1'); // One unread notification
      expect(badge).toBeInTheDocument();
    });
  });

  it('allows marking all notifications as read', async () => {
    localStorage.setItem('notification_messages', JSON.stringify(mockNotifications));

    render(
      <MockProviders>
        <NotificationPanel open={true} onClose={jest.fn()} />
      </MockProviders>
    );

    await waitFor(() => {
      const markAllReadButton = screen.getByText('Mark All Read');
      expect(markAllReadButton).toBeInTheDocument();
      fireEvent.click(markAllReadButton);
    });
  });

  it('allows clearing all notifications', async () => {
    localStorage.setItem('notification_messages', JSON.stringify(mockNotifications));

    render(
      <MockProviders>
        <NotificationPanel open={true} onClose={jest.fn()} />
      </MockProviders>
    );

    await waitFor(() => {
      const clearAllButton = screen.getByText('Clear All');
      expect(clearAllButton).toBeInTheDocument();
      fireEvent.click(clearAllButton);
    });
  });

  it('shows and hides filters when filter button is clicked', async () => {
    render(
      <MockProviders>
        <NotificationPanel open={true} onClose={jest.fn()} />
      </MockProviders>
    );

    const filterButton = screen.getByLabelText(/filter/i);
    fireEvent.click(filterButton);

    await waitFor(() => {
      expect(screen.getByText('Filters')).toBeInTheDocument();
      expect(screen.getByText('Categories:')).toBeInTheDocument();
      expect(screen.getByText('Priorities:')).toBeInTheDocument();
    });
  });

  it('shows and hides settings when settings button is clicked', async () => {
    render(
      <MockProviders>
        <NotificationPanel open={true} onClose={jest.fn()} />
      </MockProviders>
    );

    const settingsButton = screen.getByLabelText(/settings/i);
    fireEvent.click(settingsButton);

    await waitFor(() => {
      expect(screen.getByText('Notification Preferences')).toBeInTheDocument();
      expect(screen.getByText('Work Order Assignments')).toBeInTheDocument();
      expect(screen.getByText('Sound Notifications')).toBeInTheDocument();
    });
  });

  it('allows toggling notification preferences', async () => {
    render(
      <MockProviders>
        <NotificationPanel open={true} onClose={jest.fn()} />
      </MockProviders>
    );

    const settingsButton = screen.getByLabelText(/settings/i);
    fireEvent.click(settingsButton);

    await waitFor(() => {
      const workOrderSwitch = screen.getByRole('checkbox', { name: /work order assignments/i });
      expect(workOrderSwitch).toBeChecked(); // Should be checked by default
      
      fireEvent.click(workOrderSwitch);
      expect(workOrderSwitch).not.toBeChecked();
    });
  });

  it('calls onClose when notification is clicked', async () => {
    const onCloseMock = jest.fn();
    localStorage.setItem('notification_messages', JSON.stringify(mockNotifications));

    render(
      <MockProviders>
        <NotificationPanel open={true} onClose={onCloseMock} />
      </MockProviders>
    );

    await waitFor(() => {
      const notification = screen.getByText('New Work Order Assigned');
      fireEvent.click(notification);
      expect(onCloseMock).toHaveBeenCalled();
    });
  });
});