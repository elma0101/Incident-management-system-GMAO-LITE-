import React, { useState } from 'react';
import { Box, Typography, Paper, Button, Stack } from '@mui/material';
import WorkNotes from '../WorkNotes';
import { WorkNote, WorkNoteType, FileAttachment } from '../../../types';

const WorkNotesDemo: React.FC = () => {
  const [notes, setNotes] = useState<WorkNote[]>([
    {
      id: 'demo-note-1',
      workOrderId: 'demo-wo-1',
      content: 'Initial inspection completed. Equipment appears to be in good condition overall.',
      createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
      createdBy: 'john.technician',
      type: WorkNoteType.OBSERVATION,
      attachments: [
        {
          id: 'att-1',
          name: 'equipment-photo.jpg',
          size: 2048576,
          type: 'image/jpeg',
          url: 'https://via.placeholder.com/400x300/0066cc/ffffff?text=Equipment+Photo'
        }
      ]
    },
    {
      id: 'demo-note-2',
      workOrderId: 'demo-wo-1',
      content: 'Found unusual vibration in motor bearing. Requires immediate attention.',
      createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000), // 1 hour ago
      createdBy: 'jane.supervisor',
      type: WorkNoteType.ISSUE,
      attachments: []
    },
    {
      id: 'demo-note-3',
      workOrderId: 'demo-wo-1',
      content: 'Replaced bearing assembly. Motor now running smoothly. Tested for 30 minutes.',
      createdAt: new Date(Date.now() - 30 * 60 * 1000), // 30 minutes ago
      createdBy: 'john.technician',
      type: WorkNoteType.SOLUTION,
      attachments: [
        {
          id: 'att-2',
          name: 'repair-report.pdf',
          size: 1024000,
          type: 'application/pdf',
          url: '#'
        }
      ]
    }
  ]);

  const handleAddNote = (noteData: Omit<WorkNote, 'id' | 'createdAt'>) => {
    const newNote: WorkNote = {
      id: `demo-note-${Date.now()}`,
      createdAt: new Date(),
      ...noteData
    };
    setNotes(prev => [newNote, ...prev]);
  };

  const handleUpdateNote = (noteId: string, updates: Partial<WorkNote>) => {
    setNotes(prev => prev.map(note => 
      note.id === noteId ? { ...note, ...updates } : note
    ));
  };

  const handleDeleteNote = (noteId: string) => {
    setNotes(prev => prev.filter(note => note.id !== noteId));
  };

  const handleExportNotes = () => {
    console.log('Exporting notes:', notes);
    alert('Export functionality demonstrated! Check console for notes data.');
  };

  const resetDemo = () => {
    setNotes([
      {
        id: 'demo-note-1',
        workOrderId: 'demo-wo-1',
        content: 'Initial inspection completed. Equipment appears to be in good condition overall.',
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
        createdBy: 'john.technician',
        type: WorkNoteType.OBSERVATION,
        attachments: [
          {
            id: 'att-1',
            name: 'equipment-photo.jpg',
            size: 2048576,
            type: 'image/jpeg',
            url: 'https://via.placeholder.com/400x300/0066cc/ffffff?text=Equipment+Photo'
          }
        ]
      },
      {
        id: 'demo-note-2',
        workOrderId: 'demo-wo-1',
        content: 'Found unusual vibration in motor bearing. Requires immediate attention.',
        createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000),
        createdBy: 'jane.supervisor',
        type: WorkNoteType.ISSUE,
        attachments: []
      },
      {
        id: 'demo-note-3',
        workOrderId: 'demo-wo-1',
        content: 'Replaced bearing assembly. Motor now running smoothly. Tested for 30 minutes.',
        createdAt: new Date(Date.now() - 30 * 60 * 1000),
        createdBy: 'john.technician',
        type: WorkNoteType.SOLUTION,
        attachments: [
          {
            id: 'att-2',
            name: 'repair-report.pdf',
            size: 1024000,
            type: 'application/pdf',
            url: '#'
          }
        ]
      }
    ]);
  };

  return (
    <Box sx={{ p: 3 }}>
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h4" gutterBottom>
          Work Notes Component Demo
        </Typography>
        
        <Typography variant="body1" paragraph>
          This demo showcases the WorkNotes component with the following features:
        </Typography>
        
        <Box component="ul" sx={{ mb: 3 }}>
          <li>Rich text notes with timestamp and author tracking</li>
          <li>Photo capture and attachment functionality</li>
          <li>Note categorization (observation, issue, solution, general)</li>
          <li>Search and filtering capabilities</li>
          <li>Export functionality (PDF, CSV, JSON, TXT)</li>
          <li>Real-time note management</li>
          <li>Responsive design</li>
        </Box>

        <Stack direction="row" spacing={2} sx={{ mb: 3 }}>
          <Button variant="outlined" onClick={resetDemo}>
            Reset Demo Data
          </Button>
          <Typography variant="body2" color="text.secondary" sx={{ alignSelf: 'center' }}>
            Current user: john.technician (can edit own notes)
          </Typography>
        </Stack>
      </Paper>

      <Paper sx={{ p: 2 }}>
        <WorkNotes
          workOrderId="demo-wo-1"
          notes={notes}
          onAddNote={handleAddNote}
          onUpdateNote={handleUpdateNote}
          onDeleteNote={handleDeleteNote}
          onExportNotes={handleExportNotes}
          currentUserId="john.technician"
          readOnly={false}
        />
      </Paper>

      <Paper sx={{ p: 3, mt: 3, bgcolor: 'grey.50' }}>
        <Typography variant="h6" gutterBottom>
          Demo Instructions
        </Typography>
        
        <Box component="ol">
          <li>
            <strong>Add Notes:</strong> Click "Add Note" to create new notes with different types and attachments
          </li>
          <li>
            <strong>Search:</strong> Use the search bar to find notes by content or author
          </li>
          <li>
            <strong>Filter:</strong> Click "Filters" to filter by type, author, date range, or attachment presence
          </li>
          <li>
            <strong>Edit/Delete:</strong> Use the edit and delete buttons on notes created by "john.technician"
          </li>
          <li>
            <strong>View Details:</strong> Click "View Details" to see full note information in a modal
          </li>
          <li>
            <strong>Export:</strong> Click "Export" to demonstrate the export functionality
          </li>
        </Box>

        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
          Note: File uploads and some advanced features are simulated in this demo environment.
        </Typography>
      </Paper>
    </Box>
  );
};

export default WorkNotesDemo;