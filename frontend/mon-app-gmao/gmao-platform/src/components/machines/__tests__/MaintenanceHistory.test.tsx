import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import MaintenanceHistory from '../MaintenanceHistory';
import { MaintenanceRecord, MaterialUsage } from '../../../types';

const theme = createTheme();

const mockMaterialUsage: MaterialUsage[] = [
  {
    materialId: 'mat1',
    materialName: 'Filtre à huile',
    quantity: 2,
    unit: 'pcs',
    warehouseId: 'wh1',
    warehouseName: 'Entrepôt principal'
  },
  {
    materialId: 'mat2',
    materialName: 'Huile moteur 5W30',
    quantity: 5,
    unit: 'L',
    warehouseId: 'wh1',
    warehouseName: 'Entrepôt principal'
  }
];

const mockMaintenanceRecords: MaintenanceRecord[] = [
  {
    id: 'maint1',
    equipmentId: 'eq1',
    date: new Date('2024-01-15T10:00:00Z'),
    type: 'preventive',
    description: 'Maintenance préventive mensuelle - Changement d\'huile et filtres',
    technician: 'Jean Dupont',
    technicianId: 'tech1',
    duration: 120,
    cost: 150.50,
    partsUsed: mockMaterialUsage,
    notes: 'Maintenance effectuée selon le planning. Aucun problème détecté.',
    workOrderId: 'wo1',
    status: 'completed',
    completedAt: new Date('2024-01-15T12:00:00Z'),
    nextMaintenanceDate: new Date('2024-02-15T10:00:00Z')
  },
  {
    id: 'maint2',
    equipmentId: 'eq1',
    date: new Date('2024-01-10T14:30:00Z'),
    type: 'corrective',
    description: 'Réparation suite à panne du système hydraulique',
    technician: 'Marie Martin',
    technicianId: 'tech2',
    duration: 240,
    cost: 320.75,
    partsUsed: [
      {
        materialId: 'mat3',
        materialName: 'Joint hydraulique',
        quantity: 1,
        unit: 'pcs',
        warehouseId: 'wh1',
        warehouseName: 'Entrepôt principal'
      }
    ],
    notes: 'Joint défaillant remplacé. Test de pression OK.',
    workOrderId: 'wo2',
    status: 'completed',
    completedAt: new Date('2024-01-10T18:30:00Z')
  },
  {
    id: 'maint3',
    equipmentId: 'eq1',
    date: new Date('2024-01-05T09:00:00Z'),
    type: 'emergency',
    description: 'Intervention d\'urgence - Arrêt machine suite à surchauffe',
    technician: 'Pierre Durand',
    technicianId: 'tech3',
    duration: 180,
    cost: 450.00,
    partsUsed: [],
    notes: 'Problème de ventilation résolu. Nettoyage des filtres à air.',
    status: 'completed',
    completedAt: new Date('2024-01-05T12:00:00Z')
  },
  {
    id: 'maint4',
    equipmentId: 'eq1',
    date: new Date('2024-02-01T08:00:00Z'),
    type: 'preventive',
    description: 'Maintenance préventive programmée',
    technician: 'Jean Dupont',
    technicianId: 'tech1',
    duration: 90,
    partsUsed: [],
    status: 'scheduled'
  }
];

const renderWithTheme = (component: React.ReactElement) => {
  return render(
    <ThemeProvider theme={theme}>
      {component}
    </ThemeProvider>
  );
};

describe('MaintenanceHistory', () => {
  const defaultProps = {
    equipmentId: 'eq1',
    maintenanceRecords: mockMaintenanceRecords
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders maintenance history with records', () => {
    renderWithTheme(<MaintenanceHistory {...defaultProps} />);
    
    expect(screen.getByText('Historique de maintenance')).toBeInTheDocument();
    expect(screen.getByText('4 interventions trouvées')).toBeInTheDocument();
    
    // Check if maintenance records are displayed
    expect(screen.getByText('Maintenance préventive mensuelle - Changement d\'huile et filtres')).toBeInTheDocument();
    expect(screen.getByText('Réparation suite à panne du système hydraulique')).toBeInTheDocument();
    expect(screen.getByText('Intervention d\'urgence - Arrêt machine suite à surchauffe')).toBeInTheDocument();
  });

  it('displays maintenance records sorted by date (most recent first)', () => {
    renderWithTheme(<MaintenanceHistory {...defaultProps} />);
    
    const rows = screen.getAllByRole('row');
    // Skip header row, check data rows
    expect(rows[1]).toHaveTextContent('01/02/2024'); // Most recent
    expect(rows[2]).toHaveTextContent('15/01/2024');
    expect(rows[3]).toHaveTextContent('10/01/2024');
    expect(rows[4]).toHaveTextContent('05/01/2024'); // Oldest
  });

  it('shows correct maintenance type chips with proper colors', () => {
    renderWithTheme(<MaintenanceHistory {...defaultProps} />);
    
    expect(screen.getByText('Préventive')).toBeInTheDocument();
    expect(screen.getByText('Corrective')).toBeInTheDocument();
    expect(screen.getByText('Urgence')).toBeInTheDocument();
  });

  it('displays technician names and durations correctly', () => {
    renderWithTheme(<MaintenanceHistory {...defaultProps} />);
    
    expect(screen.getByText('Jean Dupont')).toBeInTheDocument();
    expect(screen.getByText('Marie Martin')).toBeInTheDocument();
    expect(screen.getByText('Pierre Durand')).toBeInTheDocument();
    
    expect(screen.getByText('2h 0m')).toBeInTheDocument(); // 120 minutes
    expect(screen.getByText('4h 0m')).toBeInTheDocument(); // 240 minutes
    expect(screen.getByText('3h 0m')).toBeInTheDocument(); // 180 minutes
  });

  it('shows status chips with correct labels', () => {
    renderWithTheme(<MaintenanceHistory {...defaultProps} />);
    
    expect(screen.getAllByText('Terminé')).toHaveLength(3);
    expect(screen.getByText('Planifié')).toBeInTheDocument();
  });

  it('displays costs when available', () => {
    renderWithTheme(<MaintenanceHistory {...defaultProps} />);
    
    expect(screen.getByText('150,50 €')).toBeInTheDocument();
    expect(screen.getByText('320,75 €')).toBeInTheDocument();
    expect(screen.getByText('450,00 €')).toBeInTheDocument();
  });

  it('expands and collapses record details when clicked', async () => {
    const user = userEvent.setup();
    renderWithTheme(<MaintenanceHistory {...defaultProps} />);
    
    // Initially, detailed information should not be visible
    expect(screen.queryByText('Description complète')).not.toBeInTheDocument();
    
    // Click on the first maintenance record row
    const firstRow = screen.getAllByRole('row')[1];
    await user.click(firstRow);
    
    // Now detailed information should be visible
    await waitFor(() => {
      expect(screen.getByText('Description complète')).toBeInTheDocument();
      expect(screen.getByText('Informations techniques')).toBeInTheDocument();
    });
    
    // Click again to collapse
    await user.click(firstRow);
    
    await waitFor(() => {
      expect(screen.queryByText('Description complète')).not.toBeInTheDocument();
    });
  });

  it('shows parts used in expanded view', async () => {
    const user = userEvent.setup();
    renderWithTheme(<MaintenanceHistory {...defaultProps} />);
    
    // Click on the first maintenance record (has parts used)
    const firstRowWithParts = screen.getAllByRole('row')[2]; // Second row has parts
    await user.click(firstRowWithParts);
    
    await waitFor(() => {
      expect(screen.getByText('Pièces utilisées')).toBeInTheDocument();
      expect(screen.getByText('Filtre à huile')).toBeInTheDocument();
      expect(screen.getByText('Huile moteur 5W30')).toBeInTheDocument();
      expect(screen.getByText('2')).toBeInTheDocument(); // Quantity
      expect(screen.getByText('5')).toBeInTheDocument(); // Quantity
    });
  });

  it('shows notes in expanded view when available', async () => {
    const user = userEvent.setup();
    renderWithTheme(<MaintenanceHistory {...defaultProps} />);
    
    // Click on a record with notes
    const rowWithNotes = screen.getAllByRole('row')[2];
    await user.click(rowWithNotes);
    
    await waitFor(() => {
      expect(screen.getByText('Notes')).toBeInTheDocument();
      expect(screen.getByText('Maintenance effectuée selon le planning. Aucun problème détecté.')).toBeInTheDocument();
    });
  });

  it('filters records by search term', async () => {
    const user = userEvent.setup();
    renderWithTheme(<MaintenanceHistory {...defaultProps} />);
    
    // Open filters
    const filterButton = screen.getByLabelText('Filtres');
    await user.click(filterButton);
    
    // Search for "hydraulique"
    const searchInput = screen.getByPlaceholderText('Description, technicien, pièces...');
    await user.type(searchInput, 'hydraulique');
    
    await waitFor(() => {
      expect(screen.getByText('1 intervention trouvée (4 au total)')).toBeInTheDocument();
      expect(screen.getByText('Réparation suite à panne du système hydraulique')).toBeInTheDocument();
      expect(screen.queryByText('Maintenance préventive mensuelle')).not.toBeInTheDocument();
    });
  });

  it('filters records by maintenance type', async () => {
    const user = userEvent.setup();
    renderWithTheme(<MaintenanceHistory {...defaultProps} />);
    
    // Open filters
    const filterButton = screen.getByLabelText('Filtres');
    await user.click(filterButton);
    
    // Filter by preventive maintenance
    const typeSelect = screen.getByLabelText('Type');
    await user.click(typeSelect);
    await user.click(screen.getByText('Préventive'));
    
    await waitFor(() => {
      expect(screen.getByText('2 interventions trouvées (4 au total)')).toBeInTheDocument();
      // Should show only preventive maintenance records
      expect(screen.queryByText('Réparation suite à panne')).not.toBeInTheDocument();
      expect(screen.queryByText('Intervention d\'urgence')).not.toBeInTheDocument();
    });
  });

  it('filters records by technician', async () => {
    const user = userEvent.setup();
    renderWithTheme(<MaintenanceHistory {...defaultProps} />);
    
    // Open filters
    const filterButton = screen.getByLabelText('Filtres');
    await user.click(filterButton);
    
    // Filter by technician
    const technicianSelect = screen.getByLabelText('Technicien');
    await user.click(technicianSelect);
    await user.click(screen.getByText('Marie Martin'));
    
    await waitFor(() => {
      expect(screen.getByText('1 intervention trouvée (4 au total)')).toBeInTheDocument();
      expect(screen.getByText('Réparation suite à panne du système hydraulique')).toBeInTheDocument();
    });
  });

  it('filters records by date range', async () => {
    const user = userEvent.setup();
    renderWithTheme(<MaintenanceHistory {...defaultProps} />);
    
    // Open filters
    const filterButton = screen.getByLabelText('Filtres');
    await user.click(filterButton);
    
    // Set date range
    const dateFromInput = screen.getByLabelText('Date de début');
    const dateToInput = screen.getByLabelText('Date de fin');
    
    await user.type(dateFromInput, '2024-01-10');
    await user.type(dateToInput, '2024-01-15');
    
    await waitFor(() => {
      expect(screen.getByText('2 interventions trouvées (4 au total)')).toBeInTheDocument();
      // Should show only records within date range
      expect(screen.queryByText('01/02/2024')).not.toBeInTheDocument(); // Future record
      expect(screen.queryByText('05/01/2024')).not.toBeInTheDocument(); // Past record
    });
  });

  it('clears all filters when clear button is clicked', async () => {
    const user = userEvent.setup();
    renderWithTheme(<MaintenanceHistory {...defaultProps} />);
    
    // Open filters and set some filters
    const filterButton = screen.getByLabelText('Filtres');
    await user.click(filterButton);
    
    const searchInput = screen.getByPlaceholderText('Description, technicien, pièces...');
    await user.type(searchInput, 'test');
    
    // Clear filters
    const clearButton = screen.getByText('Effacer');
    await user.click(clearButton);
    
    await waitFor(() => {
      expect(searchInput).toHaveValue('');
      expect(screen.getByText('4 interventions trouvées')).toBeInTheDocument();
    });
  });

  it('opens detail dialog when "Voir détails" is clicked', async () => {
    const user = userEvent.setup();
    renderWithTheme(<MaintenanceHistory {...defaultProps} />);
    
    // Expand a record first
    const firstRow = screen.getAllByRole('row')[2];
    await user.click(firstRow);
    
    // Click "Voir détails" button
    await waitFor(() => {
      const detailButton = screen.getByText('Voir détails');
      expect(detailButton).toBeInTheDocument();
    });
    
    const detailButton = screen.getByText('Voir détails');
    await user.click(detailButton);
    
    await waitFor(() => {
      expect(screen.getByText('Détails de l\'intervention')).toBeInTheDocument();
      expect(screen.getByText('Informations générales')).toBeInTheDocument();
    });
  });

  it('handles empty maintenance records', () => {
    renderWithTheme(
      <MaintenanceHistory
        equipmentId="eq1"
        maintenanceRecords={[]}
      />
    );
    
    expect(screen.getByText('Aucun historique de maintenance disponible')).toBeInTheDocument();
  });

  it('calls onRefresh when refresh button is clicked', async () => {
    const user = userEvent.setup();
    const mockOnRefresh = jest.fn();
    
    renderWithTheme(
      <MaintenanceHistory
        {...defaultProps}
        onRefresh={mockOnRefresh}
      />
    );
    
    const refreshButton = screen.getByLabelText('Actualiser');
    await user.click(refreshButton);
    
    expect(mockOnRefresh).toHaveBeenCalledTimes(1);
  });

  it('handles invalid dates gracefully', () => {
    const recordsWithInvalidDate = [
      {
        ...mockMaintenanceRecords[0],
        date: new Date('invalid-date')
      }
    ];
    
    renderWithTheme(
      <MaintenanceHistory
        equipmentId="eq1"
        maintenanceRecords={recordsWithInvalidDate}
      />
    );
    
    expect(screen.getByText('Date invalide')).toBeInTheDocument();
  });

  it('formats duration correctly for different time periods', () => {
    const recordsWithDifferentDurations = [
      {
        ...mockMaintenanceRecords[0],
        duration: 45 // 45 minutes
      },
      {
        ...mockMaintenanceRecords[1],
        duration: 125 // 2h 5m
      }
    ];
    
    renderWithTheme(
      <MaintenanceHistory
        equipmentId="eq1"
        maintenanceRecords={recordsWithDifferentDurations}
      />
    );
    
    expect(screen.getByText('45m')).toBeInTheDocument();
    expect(screen.getByText('2h 5m')).toBeInTheDocument();
  });
});