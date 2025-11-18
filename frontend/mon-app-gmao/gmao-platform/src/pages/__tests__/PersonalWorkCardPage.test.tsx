import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import PersonalWorkCardPage from '../PersonalWorkCardPage';
import { TaskProps, TaskStatus, Priority, TaskType } from '../../types';

// Mock the contexts
jest.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: {
      id: '1',
      username: 'johndoe',
      full_name: 'John Doe',
      email: 'john@example.com',
      role: 'technician'
    },
    isAuthenticated: true,
    loading: false
  })
}));

jest.mock('../../contexts/LanguageContext', () => ({
  useLanguage: () => ({
    language: 'en',
    setLanguage: jest.fn(),
    t: (key: string) => {
      const translations: Record<string, string> = {
        'workCards.personalTitle': 'My Work Orders',
        'workCards.task': 'Task',
        'workCards.status': 'Status',
        'workCards.priority': 'Priority',
        'workCards.scheduled': 'Scheduled'
      };
      return translations[key] || key;
    }
  })
}));

// Mock the hooks
jest.mock('../../hooks/useGmaoApi', () => ({
  useTasks: () => ({
    data: mockTasks,
    loading: false,
    refetch: jest.fn()
  })
}));

// Mock data
const mockTasks: TaskProps[] = [
  {
    id: 'task1',
    title: 'Repair Conveyor Belt',
    description: 'Fix the broken conveyor belt in production line A',
    status: TaskStatus.UPCOMING,
    priority: Priority.HIGH,
    type: TaskType.URGENT,
    assignee: 'John Doe',
    machine: 'Conveyor Belt A1',
    location: 'Production Line A',
    scheduledDate: new Date('2025-01-10T09:00:00'),
    dueDate: new Date('2025-01-10T17:00:00'),
    estimatedDuration: 240,
    isUrgent: true,
    attachments: [],
    workInstructions: 'Check belt tension and replace if necessary',
    notes: 'Belt showing signs of wear'
  },
  {
    id: 'task2',
    title: 'Routine Maintenance',
    description: 'Monthly maintenance check for Machine B2',
    status: TaskStatus.IN_PROGRESS,
    priority: Priority.STANDARD,
    type: TaskType.MAINTENANCE,
    assignee: 'John Doe',
    machine: 'Machine B2',
    location: 'Workshop B',
    scheduledDate: new Date('2025-01-09T14:00:00'),
    dueDate: new Date('2025-01-09T16:00:00'),
    estimatedDuration: 120,
    isUrgent: false,
    attachments: []
  }
];

const theme = createTheme();

const renderWithProviders = (component: React.ReactElement) => {
  return render(
    <ThemeProvider theme={theme}>
      {component}
    </ThemeProvider>
  );
};

describe('PersonalWorkCardPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders personal work card page with title', () => {
    renderWithProviders(<PersonalWorkCardPage />);
    
    expect(screen.getByText('My Work Orders')).toBeInTheDocument();
  });

  test('displays work order cards for assigned tasks', async () => {
    renderWithProviders(<PersonalWorkCardPage />);
    
    await waitFor(() => {
      expect(screen.getByText('Repair Conveyor Belt')).toBeInTheDocument();
      expect(screen.getByText('Routine Maintenance')).toBeInTheDocument();
    });
  });

  test('shows search functionality', () => {
    renderWithProviders(<PersonalWorkCardPage />);
    
    const searchInput = screen.getByPlaceholderText('Search work orders...');
    expect(searchInput).toBeInTheDocument();
  });

  test('filters work orders by search term', async () => {
    renderWithProviders(<PersonalWorkCardPage />);
    
    const searchInput = screen.getByPlaceholderText('Search work orders...');
    fireEvent.change(searchInput, { target: { value: 'Conveyor' } });
    
    await waitFor(() => {
      expect(screen.getByText('Repair Conveyor Belt')).toBeInTheDocument();
      expect(screen.queryByText('Routine Maintenance')).not.toBeInTheDocument();
    });
  });

  test('shows status filter dropdown', () => {
    renderWithProviders(<PersonalWorkCardPage />);
    
    const statusSelects = screen.getAllByDisplayValue('all');
    expect(statusSelects.length).toBeGreaterThanOrEqual(1); // At least one dropdown with 'all' value
  });

  test('shows priority filter dropdown', () => {
    renderWithProviders(<PersonalWorkCardPage />);
    
    const statusSelects = screen.getAllByRole('combobox');
    expect(statusSelects.length).toBeGreaterThanOrEqual(2); // Status and Priority dropdowns
  });

  test('displays work order details in cards', async () => {
    renderWithProviders(<PersonalWorkCardPage />);
    
    await waitFor(() => {
      // Check for equipment and location info
      expect(screen.getByText('Conveyor Belt A1')).toBeInTheDocument();
      expect(screen.getByText('Production Line A')).toBeInTheDocument();
      expect(screen.getByText('Machine B2')).toBeInTheDocument();
      expect(screen.getByText('Workshop B')).toBeInTheDocument();
    });
  });

  test('shows start work button for assigned tasks', async () => {
    renderWithProviders(<PersonalWorkCardPage />);
    
    await waitFor(() => {
      const startButtons = screen.getAllByText('Start');
      expect(startButtons.length).toBeGreaterThan(0);
    });
  });

  test('shows complete work button for in-progress tasks', async () => {
    renderWithProviders(<PersonalWorkCardPage />);
    
    await waitFor(() => {
      const completeButtons = screen.getAllByText('Complete');
      expect(completeButtons.length).toBeGreaterThan(0);
    });
  });

  test('displays work order count in header', async () => {
    renderWithProviders(<PersonalWorkCardPage />);
    
    await waitFor(() => {
      expect(screen.getByText(/2 work orders/)).toBeInTheDocument();
    });
  });

  test('shows refresh button', () => {
    renderWithProviders(<PersonalWorkCardPage />);
    
    expect(screen.getByText('Refresh')).toBeInTheDocument();
  });

  test('handles empty state when no work orders match filters', async () => {
    renderWithProviders(<PersonalWorkCardPage />);
    
    const searchInput = screen.getByPlaceholderText('Search work orders...');
    fireEvent.change(searchInput, { target: { value: 'NonExistentTask' } });
    
    await waitFor(() => {
      expect(screen.getByText('No work orders found')).toBeInTheDocument();
    });
  });
});