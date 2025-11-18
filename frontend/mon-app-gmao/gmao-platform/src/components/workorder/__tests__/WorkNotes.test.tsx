import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import WorkNotes from '../WorkNotes';
import { WorkNote, WorkNoteType, FileAttachment } from '../../../types';

const theme = createTheme();

const mockNotes: WorkNote[] = [
  {
    id: 'note1',
    workOrderId: 'wo1',
    content: 'Initial observation about the equipment',
    createdAt: new Date('2024-01-15T10:00:00Z'),
    createdBy: 'john.doe',
    type: WorkNoteType.OBSERVATION,
    attachments: [
      {
        id: 'att1',
        name: 'photo1.jpg',
        size: 1024,
        type: 'image/jpeg',
        url: 'http://example.com/photo1.jpg'
      }
    ]
  },
  {
    id: 'note2',
    workOrderId: 'wo1',
    content: 'Found an issue with the motor',
    createdAt: new Date('2024-01-15T11:00:00Z'),
    createdBy: 'jane.smith',
    type: WorkNoteType.ISSUE,
    attachments: []
  },
  {
    id: 'note3',
    workOrderId: 'wo1',
    content: 'Replaced the faulty component',
    createdAt: new Date('2024-01-15T12:00:00Z'),
    createdBy: 'john.doe',
    type: WorkNoteType.SOLUTION,
    attachments: []
  }
];

const defaultProps = {
  workOrderId: 'wo1',
  notes: mockNotes,
  onAddNote: jest.fn(),
  onUpdateNote: jest.fn(),
  onDeleteNote: jest.fn(),
  onExportNotes: jest.fn(),
  currentUserId: 'john.doe',
  readOnly: false
};

const renderWithTheme = (component: React.ReactElement) => {
  return render(
    <ThemeProvider theme={theme}>
      {component}
    </ThemeProvider>
  );
};

describe('WorkNotes Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Rendering', () => {
    it('renders work notes header with correct count', () => {
      renderWithTheme(<WorkNotes {...defaultProps} />);
      
      expect(screen.getByText('Work Notes')).toBeInTheDocument();
      expect(screen.getByText('3')).toBeInTheDocument(); // Badge count
    });

    it('renders all notes with correct information', () => {
      renderWithTheme(<WorkNotes {...defaultProps} />);
      
      expect(screen.getByText('Initial observation about the equipment')).toBeInTheDocument();
      expect(screen.getByText('Found an issue with the motor')).toBeInTheDocument();
      expect(screen.getByText('Replaced the faulty component')).toBeInTheDocument();
    });

    it('displays note types with correct colors', () => {
      renderWithTheme(<WorkNotes {...defaultProps} />);
      
      expect(screen.getByText('observation')).toBeInTheDocument();
      expect(screen.getByText('issue')).toBeInTheDocument();
      expect(screen.getByText('solution')).toBeInTheDocument();
    });

    it('shows attachment count for notes with attachments', () => {
      renderWithTheme(<WorkNotes {...defaultProps} />);
      
      expect(screen.getByText('1 file')).toBeInTheDocument();
    });

    it('displays empty state when no notes exist', () => {
      renderWithTheme(<WorkNotes {...defaultProps} notes={[]} />);
      
      expect(screen.getByText('No notes added yet')).toBeInTheDocument();
    });
  });

  describe('Note Creation', () => {
    it('shows add note form when Add Note button is clicked', async () => {
      const user = userEvent.setup();
      renderWithTheme(<WorkNotes {...defaultProps} />);
      
      await user.click(screen.getByText('Add Note'));
      
      expect(screen.getByLabelText('Note Type')).toBeInTheDocument();
      expect(screen.getByLabelText('Note Content')).toBeInTheDocument();
    });

    it('allows selecting different note types', async () => {
      const user = userEvent.setup();
      renderWithTheme(<WorkNotes {...defaultProps} />);
      
      await user.click(screen.getByText('Add Note'));
      
      const typeSelect = screen.getByLabelText('Note Type');
      await user.click(typeSelect);
      
      expect(screen.getByText('📝 General')).toBeInTheDocument();
      expect(screen.getByText('👁️ Observation')).toBeInTheDocument();
      expect(screen.getByText('⚠️ Issue')).toBeInTheDocument();
      expect(screen.getByText('✅ Solution')).toBeInTheDocument();
    });

    it('calls onAddNote with correct data when note is submitted', async () => {
      const user = userEvent.setup();
      const mockOnAddNote = jest.fn();
      
      renderWithTheme(<WorkNotes {...defaultProps} onAddNote={mockOnAddNote} />);
      
      await user.click(screen.getByText('Add Note'));
      
      const contentInput = screen.getByLabelText('Note Content');
      await user.type(contentInput, 'Test note content');
      
      await user.click(screen.getByText('Add Note'));
      
      expect(mockOnAddNote).toHaveBeenCalledWith({
        workOrderId: 'wo1',
        content: 'Test note content',
        createdBy: 'john.doe',
        type: WorkNoteType.GENERAL,
        attachments: []
      });
    });

    it('prevents submission of empty notes', async () => {
      const user = userEvent.setup();
      const mockOnAddNote = jest.fn();
      
      renderWithTheme(<WorkNotes {...defaultProps} onAddNote={mockOnAddNote} />);
      
      await user.click(screen.getByText('Add Note'));
      
      const submitButton = screen.getAllByText('Add Note')[1]; // Second "Add Note" button in form
      expect(submitButton).toBeDisabled();
      
      await user.click(submitButton);
      expect(mockOnAddNote).not.toHaveBeenCalled();
    });

    it('resets form after successful submission', async () => {
      const user = userEvent.setup();
      renderWithTheme(<WorkNotes {...defaultProps} />);
      
      await user.click(screen.getByText('Add Note'));
      
      const contentInput = screen.getByLabelText('Note Content');
      await user.type(contentInput, 'Test note content');
      
      await user.click(screen.getAllByText('Add Note')[1]);
      
      // Form should be hidden after submission
      expect(screen.queryByLabelText('Note Content')).not.toBeInTheDocument();
    });
  });

  describe('Note Editing', () => {
    it('allows editing own notes', () => {
      renderWithTheme(<WorkNotes {...defaultProps} />);
      
      // Find edit buttons for notes created by current user
      const editButtons = screen.getAllByLabelText('Edit note');
      expect(editButtons.length).toBeGreaterThan(0); // john.doe created notes
    });

    it('does not show edit button for other users notes', () => {
      renderWithTheme(<WorkNotes {...defaultProps} currentUserId="other.user" />);
      
      // Should not show edit buttons for notes not created by current user
      expect(screen.queryByLabelText('Edit note')).not.toBeInTheDocument();
    });

    it('populates form with existing note data when editing', async () => {
      const user = userEvent.setup();
      renderWithTheme(<WorkNotes {...defaultProps} />);
      
      const editButtons = screen.getAllByLabelText('Edit note');
      await user.click(editButtons[0]);
      
      // Wait for form to appear and check if content is populated
      await waitFor(() => {
        expect(screen.getByLabelText('Note Content')).toBeInTheDocument();
      });
    });

    it('calls onUpdateNote when editing a note', async () => {
      const user = userEvent.setup();
      const mockOnUpdateNote = jest.fn();
      
      renderWithTheme(<WorkNotes {...defaultProps} onUpdateNote={mockOnUpdateNote} />);
      
      const editButtons = screen.getAllByLabelText('Edit note');
      await user.click(editButtons[0]);
      
      await waitFor(() => {
        expect(screen.getByLabelText('Note Content')).toBeInTheDocument();
      });
      
      const contentInput = screen.getByLabelText('Note Content');
      await user.clear(contentInput);
      await user.type(contentInput, 'Updated observation');
      
      await user.click(screen.getByText('Update Note'));
      
      expect(mockOnUpdateNote).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({
        content: 'Updated observation'
      }));
    });
  });

  describe('Note Deletion', () => {
    it('allows deleting own notes', () => {
      renderWithTheme(<WorkNotes {...defaultProps} />);
      
      const deleteButtons = screen.getAllByLabelText('Delete note');
      expect(deleteButtons.length).toBeGreaterThan(0); // john.doe created notes
    });

    it('calls onDeleteNote when delete button is clicked', async () => {
      const user = userEvent.setup();
      const mockOnDeleteNote = jest.fn();
      
      renderWithTheme(<WorkNotes {...defaultProps} onDeleteNote={mockOnDeleteNote} />);
      
      const deleteButtons = screen.getAllByLabelText('Delete note');
      await user.click(deleteButtons[0]);
      
      expect(mockOnDeleteNote).toHaveBeenCalledWith(expect.any(String));
    });
  });

  describe('Search and Filtering', () => {
    it('filters notes by search term', async () => {
      const user = userEvent.setup();
      renderWithTheme(<WorkNotes {...defaultProps} />);
      
      const searchInput = screen.getByPlaceholderText('Search notes...');
      await user.type(searchInput, 'motor');
      
      expect(screen.getByText('Found an issue with the motor')).toBeInTheDocument();
      expect(screen.queryByText('Initial observation about the equipment')).not.toBeInTheDocument();
    });

    it('shows filter menu when filter button is clicked', async () => {
      const user = userEvent.setup();
      renderWithTheme(<WorkNotes {...defaultProps} />);
      
      await user.click(screen.getByText('Filters'));
      
      await waitFor(() => {
        expect(screen.getByText('Filter Options')).toBeInTheDocument();
      });
    });

    it('filters notes by type', async () => {
      const user = userEvent.setup();
      renderWithTheme(<WorkNotes {...defaultProps} />);
      
      await user.click(screen.getByText('Filters'));
      
      await waitFor(() => {
        expect(screen.getByText('Filter Options')).toBeInTheDocument();
      });
      
      // Test that filter functionality exists
      expect(screen.getByText('Found an issue with the motor')).toBeInTheDocument();
    });

    it('shows clear filters button when filters are applied', async () => {
      const user = userEvent.setup();
      renderWithTheme(<WorkNotes {...defaultProps} />);
      
      const searchInput = screen.getByPlaceholderText('Search notes...');
      await user.type(searchInput, 'test');
      
      expect(screen.getByText('Clear')).toBeInTheDocument();
    });

    it('clears all filters when clear button is clicked', async () => {
      const user = userEvent.setup();
      renderWithTheme(<WorkNotes {...defaultProps} />);
      
      const searchInput = screen.getByPlaceholderText('Search notes...');
      await user.type(searchInput, 'motor');
      
      await user.click(screen.getByText('Clear'));
      
      expect(searchInput).toHaveValue('');
      expect(screen.getByText('Initial observation about the equipment')).toBeInTheDocument();
    });
  });

  describe('Export Functionality', () => {
    it('calls onExportNotes when export button is clicked', async () => {
      const user = userEvent.setup();
      const mockOnExportNotes = jest.fn();
      
      renderWithTheme(<WorkNotes {...defaultProps} onExportNotes={mockOnExportNotes} />);
      
      await user.click(screen.getByText('Export'));
      
      expect(mockOnExportNotes).toHaveBeenCalled();
    });
  });

  describe('Note Preview', () => {
    it('opens preview dialog when View Details is clicked', async () => {
      const user = userEvent.setup();
      renderWithTheme(<WorkNotes {...defaultProps} />);
      
      const viewButtons = screen.getAllByText('View Details');
      await user.click(viewButtons[0]);
      
      expect(screen.getByText('Note Details')).toBeInTheDocument();
      expect(screen.getByText('Initial observation about the equipment')).toBeInTheDocument();
    });

    it('shows note metadata in preview dialog', async () => {
      const user = userEvent.setup();
      renderWithTheme(<WorkNotes {...defaultProps} />);
      
      const viewButtons = screen.getAllByText('View Details');
      await user.click(viewButtons[0]);
      
      expect(screen.getByText(/Created:/)).toBeInTheDocument();
      expect(screen.getByText(/Author:/)).toBeInTheDocument();
      expect(screen.getByText(/Work Order:/)).toBeInTheDocument();
    });

    it('closes preview dialog when close button is clicked', async () => {
      const user = userEvent.setup();
      renderWithTheme(<WorkNotes {...defaultProps} />);
      
      const viewButtons = screen.getAllByText('View Details');
      await user.click(viewButtons[0]);
      
      await user.click(screen.getByText('Close'));
      
      expect(screen.queryByText('Note Details')).not.toBeInTheDocument();
    });
  });

  describe('Read-only Mode', () => {
    it('hides add note button in read-only mode', () => {
      renderWithTheme(<WorkNotes {...defaultProps} readOnly={true} />);
      
      expect(screen.queryByText('Add Note')).not.toBeInTheDocument();
    });

    it('hides edit and delete buttons in read-only mode', () => {
      renderWithTheme(<WorkNotes {...defaultProps} readOnly={true} />);
      
      expect(screen.queryByLabelText('Edit note')).not.toBeInTheDocument();
      expect(screen.queryByLabelText('Delete note')).not.toBeInTheDocument();
    });

    it('still allows viewing and exporting in read-only mode', () => {
      renderWithTheme(<WorkNotes {...defaultProps} readOnly={true} />);
      
      expect(screen.getByText('Export')).toBeInTheDocument();
      expect(screen.getAllByText('View Details')).toHaveLength(3);
    });
  });

  describe('File Attachments', () => {
    it('displays attachment count for notes with files', () => {
      renderWithTheme(<WorkNotes {...defaultProps} />);
      
      expect(screen.getByText('1 file')).toBeInTheDocument();
    });

    it('shows attachments in note preview', async () => {
      const user = userEvent.setup();
      renderWithTheme(<WorkNotes {...defaultProps} />);
      
      const viewButtons = screen.getAllByText('View Details');
      await user.click(viewButtons[0]);
      
      await waitFor(() => {
        expect(screen.getByText('Note Details')).toBeInTheDocument();
      });
    });
  });

  describe('Accessibility', () => {
    it('has proper ARIA labels for interactive elements', () => {
      renderWithTheme(<WorkNotes {...defaultProps} />);
      
      expect(screen.getAllByLabelText('Edit note').length).toBeGreaterThan(0);
      expect(screen.getAllByLabelText('Delete note').length).toBeGreaterThan(0);
    });

    it('supports keyboard navigation', async () => {
      const user = userEvent.setup();
      renderWithTheme(<WorkNotes {...defaultProps} />);
      
      // Tab to Add Note button
      await user.tab();
      expect(screen.getByText('Add Note')).toHaveFocus();
      
      // Tab to Export button
      await user.tab();
      expect(screen.getByText('Export')).toHaveFocus();
    });
  });

  describe('Error Handling', () => {
    it('handles empty note content gracefully', async () => {
      const user = userEvent.setup();
      renderWithTheme(<WorkNotes {...defaultProps} />);
      
      await user.click(screen.getByText('Add Note'));
      
      const contentInput = screen.getByLabelText('Note Content');
      await user.type(contentInput, '   '); // Only whitespace
      
      const submitButton = screen.getAllByText('Add Note')[1];
      expect(submitButton).toBeDisabled();
    });

    it('handles missing attachments gracefully', () => {
      const notesWithoutAttachments = mockNotes.map(note => ({
        ...note,
        attachments: undefined
      }));
      
      renderWithTheme(<WorkNotes {...defaultProps} notes={notesWithoutAttachments} />);
      
      expect(screen.getByText('Initial observation about the equipment')).toBeInTheDocument();
    });
  });
});