import React, { useState, useCallback, useMemo } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Grid,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Chip,
  IconButton,
  Menu,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  Stack,
  Divider,
  Alert,
  Tooltip,
  Badge
} from '@mui/material';
import {
  Add as AddIcon,
  Search as SearchIcon,
  FilterList as FilterIcon,
  GetApp as ExportIcon,
  PhotoCamera as PhotoIcon,
  AttachFile as AttachIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Visibility as ViewIcon,
  Clear as ClearIcon
} from '@mui/icons-material';
import { 
  WorkNote, 
  WorkNoteType, 
  FileAttachment 
} from '../../types';
import FileUpload from '../common/FileUpload';
import FilePreview from '../common/FilePreview';

interface WorkNotesProps {
  workOrderId: string;
  notes: WorkNote[];
  onAddNote: (note: Omit<WorkNote, 'id' | 'createdAt'>) => void;
  onUpdateNote: (noteId: string, updates: Partial<WorkNote>) => void;
  onDeleteNote: (noteId: string) => void;
  onExportNotes: () => void;
  currentUserId: string;
  readOnly?: boolean;
}

interface NoteFilters {
  type: WorkNoteType | 'all';
  author: string | 'all';
  dateRange: 'all' | 'today' | 'week' | 'month';
  hasAttachments: boolean | null;
}

const WorkNotes: React.FC<WorkNotesProps> = ({
  workOrderId,
  notes,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
  onExportNotes,
  currentUserId,
  readOnly = false
}) => {
  // State for note creation/editing
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteContent, setNoteContent] = useState('');
  const [noteType, setNoteType] = useState<WorkNoteType>(WorkNoteType.GENERAL);
  const [attachments, setAttachments] = useState<FileAttachment[]>([]);
  
  // State for search and filtering
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState<NoteFilters>({
    type: 'all',
    author: 'all',
    dateRange: 'all',
    hasAttachments: null
  });
  const [filterMenuAnchor, setFilterMenuAnchor] = useState<null | HTMLElement>(null);
  
  // State for note preview
  const [previewNote, setPreviewNote] = useState<WorkNote | null>(null);

  // Get unique authors for filter dropdown
  const uniqueAuthors = useMemo(() => {
    const authors = new Set(notes.map(note => note.createdBy));
    return Array.from(authors);
  }, [notes]);

  // Filter and search notes
  const filteredNotes = useMemo(() => {
    let filtered = notes;

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(note =>
        note.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
        note.createdBy.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Apply type filter
    if (filters.type !== 'all') {
      filtered = filtered.filter(note => note.type === filters.type);
    }

    // Apply author filter
    if (filters.author !== 'all') {
      filtered = filtered.filter(note => note.createdBy === filters.author);
    }

    // Apply date range filter
    if (filters.dateRange !== 'all') {
      const now = new Date();
      const filterDate = new Date();
      
      switch (filters.dateRange) {
        case 'today':
          filterDate.setHours(0, 0, 0, 0);
          break;
        case 'week':
          filterDate.setDate(now.getDate() - 7);
          break;
        case 'month':
          filterDate.setMonth(now.getMonth() - 1);
          break;
      }
      
      filtered = filtered.filter(note => note.createdAt >= filterDate);
    }

    // Apply attachments filter
    if (filters.hasAttachments !== null) {
      filtered = filtered.filter(note => 
        filters.hasAttachments 
          ? note.attachments && note.attachments.length > 0
          : !note.attachments || note.attachments.length === 0
      );
    }

    // Sort by creation date (newest first)
    return filtered.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }, [notes, searchTerm, filters]);

  // Handle note submission
  const handleSubmitNote = useCallback(() => {
    if (!noteContent.trim()) return;

    const noteData = {
      workOrderId,
      content: noteContent.trim(),
      createdBy: currentUserId,
      type: noteType,
      attachments: [...attachments]
    };

    if (editingNoteId) {
      onUpdateNote(editingNoteId, noteData);
      setEditingNoteId(null);
    } else {
      onAddNote(noteData);
    }

    // Reset form
    setNoteContent('');
    setNoteType(WorkNoteType.GENERAL);
    setAttachments([]);
    setIsAddingNote(false);
  }, [noteContent, noteType, attachments, workOrderId, currentUserId, editingNoteId, onAddNote, onUpdateNote]);

  // Handle note editing
  const handleEditNote = useCallback((note: WorkNote) => {
    setEditingNoteId(note.id);
    setNoteContent(note.content);
    setNoteType(note.type);
    setAttachments(note.attachments || []);
    setIsAddingNote(true);
  }, []);

  // Handle cancel editing
  const handleCancelEdit = useCallback(() => {
    setIsAddingNote(false);
    setEditingNoteId(null);
    setNoteContent('');
    setNoteType(WorkNoteType.GENERAL);
    setAttachments([]);
  }, []);

  // Handle filter changes
  const handleFilterChange = useCallback((key: keyof NoteFilters, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  }, []);

  // Clear all filters
  const handleClearFilters = useCallback(() => {
    setFilters({
      type: 'all',
      author: 'all',
      dateRange: 'all',
      hasAttachments: null
    });
    setSearchTerm('');
  }, []);

  // Get note type color
  const getNoteTypeColor = (type: WorkNoteType) => {
    switch (type) {
      case WorkNoteType.ISSUE:
        return 'error';
      case WorkNoteType.SOLUTION:
        return 'success';
      case WorkNoteType.OBSERVATION:
        return 'info';
      default:
        return 'default';
    }
  };

  // Get note type icon
  const getNoteTypeIcon = (type: WorkNoteType) => {
    switch (type) {
      case WorkNoteType.ISSUE:
        return '⚠️';
      case WorkNoteType.SOLUTION:
        return '✅';
      case WorkNoteType.OBSERVATION:
        return '👁️';
      default:
        return '📝';
    }
  };

  // Format relative time
  const formatRelativeTime = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <Box>
      {/* Header with search and controls */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h6">
          Work Notes
          <Badge badgeContent={filteredNotes.length} color="primary" sx={{ ml: 2 }} />
        </Typography>
        
        <Stack direction="row" spacing={1}>
          {!readOnly && (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setIsAddingNote(true)}
              disabled={isAddingNote}
            >
              Add Note
            </Button>
          )}
          
          <Button
            variant="outlined"
            startIcon={<ExportIcon />}
            onClick={onExportNotes}
          >
            Export
          </Button>
        </Stack>
      </Box>

      {/* Search and Filter Bar */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                placeholder="Search notes..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />
                }}
              />
            </Grid>
            
            <Grid item xs={12} md={6}>
              <Stack direction="row" spacing={1} justifyContent="flex-end">
                <Button
                  variant="outlined"
                  startIcon={<FilterIcon />}
                  onClick={(e) => setFilterMenuAnchor(e.currentTarget)}
                  color={Object.values(filters).some(v => v !== 'all' && v !== null) ? 'primary' : 'inherit'}
                >
                  Filters
                </Button>
                
                {(searchTerm || Object.values(filters).some(v => v !== 'all' && v !== null)) && (
                  <Button
                    variant="text"
                    startIcon={<ClearIcon />}
                    onClick={handleClearFilters}
                    size="small"
                  >
                    Clear
                  </Button>
                )}
              </Stack>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Add/Edit Note Form */}
      {isAddingNote && (
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              {editingNoteId ? 'Edit Note' : 'Add New Note'}
            </Typography>
            
            <Grid container spacing={2}>
              <Grid item xs={12} md={3}>
                <FormControl fullWidth>
                  <InputLabel>Note Type</InputLabel>
                  <Select
                    value={noteType}
                    onChange={(e) => setNoteType(e.target.value as WorkNoteType)}
                    label="Note Type"
                  >
                    <MenuItem value={WorkNoteType.GENERAL}>
                      {getNoteTypeIcon(WorkNoteType.GENERAL)} General
                    </MenuItem>
                    <MenuItem value={WorkNoteType.OBSERVATION}>
                      {getNoteTypeIcon(WorkNoteType.OBSERVATION)} Observation
                    </MenuItem>
                    <MenuItem value={WorkNoteType.ISSUE}>
                      {getNoteTypeIcon(WorkNoteType.ISSUE)} Issue
                    </MenuItem>
                    <MenuItem value={WorkNoteType.SOLUTION}>
                      {getNoteTypeIcon(WorkNoteType.SOLUTION)} Solution
                    </MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              
              <Grid item xs={12} md={9}>
                <TextField
                  fullWidth
                  multiline
                  rows={4}
                  label="Note Content"
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  placeholder="Enter your note here..."
                />
              </Grid>
              
              <Grid item xs={12}>
                <FileUpload
                  files={attachments}
                  onFilesChange={setAttachments}
                  maxFiles={10}
                  acceptedTypes={[
                    'image/jpeg', 
                    'image/png', 
                    'image/gif',
                    'application/pdf',
                    'text/plain',
                    'application/msword',
                    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
                  ]}
                  showPreview
                />
              </Grid>
              
              <Grid item xs={12}>
                <Stack direction="row" spacing={2}>
                  <Button
                    variant="contained"
                    onClick={handleSubmitNote}
                    disabled={!noteContent.trim()}
                  >
                    {editingNoteId ? 'Update Note' : 'Add Note'}
                  </Button>
                  
                  <Button
                    variant="outlined"
                    onClick={handleCancelEdit}
                  >
                    Cancel
                  </Button>
                </Stack>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      )}

      {/* Notes List */}
      {filteredNotes.length === 0 ? (
        <Card>
          <CardContent>
            <Typography color="text.secondary" textAlign="center" py={4}>
              {notes.length === 0 
                ? 'No notes added yet' 
                : 'No notes match your search criteria'
              }
            </Typography>
          </CardContent>
        </Card>
      ) : (
        <List>
          {filteredNotes.map((note, index) => (
            <Card key={note.id} sx={{ mb: 2 }}>
              <CardContent>
                <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
                  <Box display="flex" alignItems="center" gap={1}>
                    <Chip
                      label={note.type.replace('_', ' ')}
                      size="small"
                      color={getNoteTypeColor(note.type)}
                      icon={<span>{getNoteTypeIcon(note.type)}</span>}
                    />
                    
                    {note.attachments && note.attachments.length > 0 && (
                      <Chip
                        label={`${note.attachments.length} file${note.attachments.length > 1 ? 's' : ''}`}
                        size="small"
                        variant="outlined"
                        icon={<AttachIcon />}
                      />
                    )}
                  </Box>
                  
                  {!readOnly && note.createdBy === currentUserId && (
                    <Stack direction="row" spacing={1}>
                      <Tooltip title="Edit note">
                        <IconButton
                          size="small"
                          onClick={() => handleEditNote(note)}
                        >
                          <EditIcon />
                        </IconButton>
                      </Tooltip>
                      
                      <Tooltip title="Delete note">
                        <IconButton
                          size="small"
                          onClick={() => onDeleteNote(note.id)}
                          color="error"
                        >
                          <DeleteIcon />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  )}
                </Box>
                
                <Typography variant="body1" sx={{ mb: 2, whiteSpace: 'pre-wrap' }}>
                  {note.content}
                </Typography>
                
                {note.attachments && note.attachments.length > 0 && (
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="subtitle2" gutterBottom>
                      Attachments:
                    </Typography>
                    <Grid container spacing={1}>
                      {note.attachments.map((attachment) => (
                        <Grid item key={attachment.id}>
                          <FilePreview
                            file={attachment}
                            showActions
                            compact
                          />
                        </Grid>
                      ))}
                    </Grid>
                  </Box>
                )}
                
                <Divider sx={{ my: 2 }} />
                
                <Box display="flex" justifyContent="space-between" alignItems="center">
                  <Typography variant="caption" color="text.secondary">
                    By {note.createdBy} • {formatRelativeTime(note.createdAt)}
                  </Typography>
                  
                  <Button
                    size="small"
                    startIcon={<ViewIcon />}
                    onClick={() => setPreviewNote(note)}
                  >
                    View Details
                  </Button>
                </Box>
              </CardContent>
            </Card>
          ))}
        </List>
      )}

      {/* Filter Menu */}
      <Menu
        anchorEl={filterMenuAnchor}
        open={Boolean(filterMenuAnchor)}
        onClose={() => setFilterMenuAnchor(null)}
        PaperProps={{ sx: { minWidth: 300 } }}
      >
        <Box sx={{ p: 2 }}>
          <Typography variant="subtitle2" gutterBottom>
            Filter Options
          </Typography>
          
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <FormControl fullWidth size="small">
                <InputLabel>Note Type</InputLabel>
                <Select
                  value={filters.type}
                  onChange={(e) => handleFilterChange('type', e.target.value)}
                  label="Note Type"
                >
                  <MenuItem value="all">All Types</MenuItem>
                  <MenuItem value={WorkNoteType.GENERAL}>General</MenuItem>
                  <MenuItem value={WorkNoteType.OBSERVATION}>Observation</MenuItem>
                  <MenuItem value={WorkNoteType.ISSUE}>Issue</MenuItem>
                  <MenuItem value={WorkNoteType.SOLUTION}>Solution</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12}>
              <FormControl fullWidth size="small">
                <InputLabel>Author</InputLabel>
                <Select
                  value={filters.author}
                  onChange={(e) => handleFilterChange('author', e.target.value)}
                  label="Author"
                >
                  <MenuItem value="all">All Authors</MenuItem>
                  {uniqueAuthors.map((author) => (
                    <MenuItem key={author} value={author}>
                      {author}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12}>
              <FormControl fullWidth size="small">
                <InputLabel>Date Range</InputLabel>
                <Select
                  value={filters.dateRange}
                  onChange={(e) => handleFilterChange('dateRange', e.target.value)}
                  label="Date Range"
                >
                  <MenuItem value="all">All Time</MenuItem>
                  <MenuItem value="today">Today</MenuItem>
                  <MenuItem value="week">Last Week</MenuItem>
                  <MenuItem value="month">Last Month</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12}>
              <FormControl fullWidth size="small">
                <InputLabel>Attachments</InputLabel>
                <Select
                  value={filters.hasAttachments === null ? 'all' : filters.hasAttachments.toString()}
                  onChange={(e) => {
                    const value = e.target.value;
                    handleFilterChange('hasAttachments', 
                      value === 'all' ? null : value === 'true'
                    );
                  }}
                  label="Attachments"
                >
                  <MenuItem value="all">All Notes</MenuItem>
                  <MenuItem value="true">With Attachments</MenuItem>
                  <MenuItem value="false">Without Attachments</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </Box>
      </Menu>

      {/* Note Preview Dialog */}
      <Dialog
        open={Boolean(previewNote)}
        onClose={() => setPreviewNote(null)}
        maxWidth="md"
        fullWidth
      >
        {previewNote && (
          <>
            <DialogTitle>
              <Box display="flex" alignItems="center" gap={1}>
                <Chip
                  label={previewNote.type.replace('_', ' ')}
                  size="small"
                  color={getNoteTypeColor(previewNote.type)}
                  icon={<span>{getNoteTypeIcon(previewNote.type)}</span>}
                />
                <Typography variant="h6">
                  Note Details
                </Typography>
              </Box>
            </DialogTitle>
            
            <DialogContent>
              <Typography variant="body1" sx={{ mb: 3, whiteSpace: 'pre-wrap' }}>
                {previewNote.content}
              </Typography>
              
              {previewNote.attachments && previewNote.attachments.length > 0 && (
                <Box sx={{ mb: 3 }}>
                  <Typography variant="subtitle1" gutterBottom>
                    Attachments ({previewNote.attachments.length})
                  </Typography>
                  <Grid container spacing={2}>
                    {previewNote.attachments.map((attachment) => (
                      <Grid item xs={12} sm={6} md={4} key={attachment.id}>
                        <FilePreview
                          file={attachment}
                          showActions
                        />
                      </Grid>
                    ))}
                  </Grid>
                </Box>
              )}
              
              <Box sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                <Typography variant="body2" color="text.secondary">
                  <strong>Created:</strong> {previewNote.createdAt.toLocaleString()}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  <strong>Author:</strong> {previewNote.createdBy}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  <strong>Work Order:</strong> {previewNote.workOrderId}
                </Typography>
              </Box>
            </DialogContent>
            
            <DialogActions>
              <Button onClick={() => setPreviewNote(null)}>
                Close
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Box>
  );
};

export default WorkNotes;