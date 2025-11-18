import { workOrderNotesService } from '../workOrderNotesService';
import { WorkNote, WorkNoteType } from '../../types';

// Mock DOM APIs
Object.defineProperty(window, 'URL', {
  value: {
    createObjectURL: jest.fn(() => 'mock-url'),
    revokeObjectURL: jest.fn()
  }
});

Object.defineProperty(document, 'createElement', {
  value: jest.fn(() => ({
    href: '',
    download: '',
    click: jest.fn(),
    style: {}
  }))
});

Object.defineProperty(document.body, 'appendChild', {
  value: jest.fn()
});

Object.defineProperty(document.body, 'removeChild', {
  value: jest.fn()
});

// Mock window.open for PDF export
Object.defineProperty(window, 'open', {
  value: jest.fn(() => ({
    onload: null,
    print: jest.fn()
  }))
});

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

describe('WorkOrderNotesService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('exportNotes', () => {
    it('exports notes to CSV format', async () => {
      const createElementSpy = jest.spyOn(document, 'createElement');
      const mockLink = {
        href: '',
        download: '',
        click: jest.fn(),
        style: {}
      };
      createElementSpy.mockReturnValue(mockLink as any);

      await workOrderNotesService.exportNotes(
        'wo1',
        mockNotes,
        { format: 'csv', includeAttachments: true },
        'Test Work Order'
      );

      expect(createElementSpy).toHaveBeenCalledWith('a');
      expect(mockLink.download).toContain('work-order-notes-wo1');
      expect(mockLink.download).toContain('.csv');
      expect(mockLink.click).toHaveBeenCalled();
    });

    it('exports notes to JSON format', async () => {
      const createElementSpy = jest.spyOn(document, 'createElement');
      const mockLink = {
        href: '',
        download: '',
        click: jest.fn(),
        style: {}
      };
      createElementSpy.mockReturnValue(mockLink as any);

      await workOrderNotesService.exportNotes(
        'wo1',
        mockNotes,
        { format: 'json', includeAttachments: true },
        'Test Work Order'
      );

      expect(createElementSpy).toHaveBeenCalledWith('a');
      expect(mockLink.download).toContain('.json');
      expect(mockLink.click).toHaveBeenCalled();
    });

    it('exports notes to text format', async () => {
      const createElementSpy = jest.spyOn(document, 'createElement');
      const mockLink = {
        href: '',
        download: '',
        click: jest.fn(),
        style: {}
      };
      createElementSpy.mockReturnValue(mockLink as any);

      await workOrderNotesService.exportNotes(
        'wo1',
        mockNotes,
        { format: 'txt', includeAttachments: true },
        'Test Work Order'
      );

      expect(createElementSpy).toHaveBeenCalledWith('a');
      expect(mockLink.download).toContain('.txt');
      expect(mockLink.click).toHaveBeenCalled();
    });

    it('exports notes to PDF format', async () => {
      const windowOpenSpy = jest.spyOn(window, 'open');
      const mockWindow = {
        onload: null,
        print: jest.fn()
      };
      windowOpenSpy.mockReturnValue(mockWindow as any);

      await workOrderNotesService.exportNotes(
        'wo1',
        mockNotes,
        { format: 'pdf', includeAttachments: true },
        'Test Work Order'
      );

      expect(windowOpenSpy).toHaveBeenCalled();
    });

    it('throws error for unsupported format', async () => {
      await expect(
        workOrderNotesService.exportNotes(
          'wo1',
          mockNotes,
          { format: 'xml' as any, includeAttachments: true }
        )
      ).rejects.toThrow('Unsupported export format: xml');
    });
  });

  describe('searchNotes', () => {
    it('returns all notes when search term is empty', () => {
      const result = workOrderNotesService.searchNotes(mockNotes, '');
      expect(result).toEqual(mockNotes);
    });

    it('filters notes by content', () => {
      const result = workOrderNotesService.searchNotes(mockNotes, 'motor');
      expect(result).toHaveLength(1);
      expect(result[0].content).toContain('motor');
    });

    it('filters notes by author', () => {
      const result = workOrderNotesService.searchNotes(mockNotes, 'john.doe');
      expect(result).toHaveLength(2);
      expect(result.every(note => note.createdBy === 'john.doe')).toBe(true);
    });

    it('filters notes by type', () => {
      const result = workOrderNotesService.searchNotes(mockNotes, 'observation');
      expect(result).toHaveLength(1);
      expect(result[0].type).toBe(WorkNoteType.OBSERVATION);
    });

    it('performs case-insensitive search', () => {
      const result = workOrderNotesService.searchNotes(mockNotes, 'MOTOR');
      expect(result).toHaveLength(1);
      expect(result[0].content).toContain('motor');
    });
  });

  describe('filterNotes', () => {
    it('filters notes by type', () => {
      const result = workOrderNotesService.filterNotes(mockNotes, {
        types: [WorkNoteType.ISSUE]
      });
      expect(result).toHaveLength(1);
      expect(result[0].type).toBe(WorkNoteType.ISSUE);
    });

    it('filters notes by multiple types', () => {
      const result = workOrderNotesService.filterNotes(mockNotes, {
        types: [WorkNoteType.ISSUE, WorkNoteType.SOLUTION]
      });
      expect(result).toHaveLength(2);
      expect(result.every(note => 
        note.type === WorkNoteType.ISSUE || note.type === WorkNoteType.SOLUTION
      )).toBe(true);
    });

    it('filters notes by author', () => {
      const result = workOrderNotesService.filterNotes(mockNotes, {
        authors: ['john.doe']
      });
      expect(result).toHaveLength(2);
      expect(result.every(note => note.createdBy === 'john.doe')).toBe(true);
    });

    it('filters notes by date range', () => {
      const result = workOrderNotesService.filterNotes(mockNotes, {
        dateRange: {
          start: new Date('2024-01-15T10:30:00Z'),
          end: new Date('2024-01-15T11:30:00Z')
        }
      });
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('note2');
    });

    it('filters notes by attachment presence', () => {
      const result = workOrderNotesService.filterNotes(mockNotes, {
        hasAttachments: true
      });
      expect(result).toHaveLength(1);
      expect(result[0].attachments).toBeDefined();
      expect(result[0].attachments!.length).toBeGreaterThan(0);
    });

    it('filters notes without attachments', () => {
      const result = workOrderNotesService.filterNotes(mockNotes, {
        hasAttachments: false
      });
      expect(result).toHaveLength(2);
      expect(result.every(note => !note.attachments || note.attachments.length === 0)).toBe(true);
    });

    it('applies multiple filters simultaneously', () => {
      const result = workOrderNotesService.filterNotes(mockNotes, {
        types: [WorkNoteType.OBSERVATION, WorkNoteType.SOLUTION],
        authors: ['john.doe'],
        hasAttachments: false
      });
      expect(result).toHaveLength(1);
      expect(result[0].type).toBe(WorkNoteType.SOLUTION);
      expect(result[0].createdBy).toBe('john.doe');
    });

    it('returns empty array when no notes match filters', () => {
      const result = workOrderNotesService.filterNotes(mockNotes, {
        types: [WorkNoteType.GENERAL],
        authors: ['nonexistent.user']
      });
      expect(result).toHaveLength(0);
    });
  });

  describe('getNotesStatistics', () => {
    it('calculates correct statistics for notes', () => {
      const stats = workOrderNotesService.getNotesStatistics(mockNotes);
      
      expect(stats.total).toBe(3);
      expect(stats.byType[WorkNoteType.OBSERVATION]).toBe(1);
      expect(stats.byType[WorkNoteType.ISSUE]).toBe(1);
      expect(stats.byType[WorkNoteType.SOLUTION]).toBe(1);
      expect(stats.byAuthor['john.doe']).toBe(2);
      expect(stats.byAuthor['jane.smith']).toBe(1);
      expect(stats.totalAttachments).toBe(1);
      expect(stats.mostActiveAuthor).toBe('john.doe');
      expect(stats.mostCommonType).toBe(WorkNoteType.OBSERVATION); // First in sort order
    });

    it('calculates average content length', () => {
      const stats = workOrderNotesService.getNotesStatistics(mockNotes);
      
      const totalLength = mockNotes.reduce((sum, note) => sum + note.content.length, 0);
      const expectedAverage = Math.round(totalLength / mockNotes.length);
      
      expect(stats.averageLength).toBe(expectedAverage);
    });

    it('handles empty notes array', () => {
      const stats = workOrderNotesService.getNotesStatistics([]);
      
      expect(stats.total).toBe(0);
      expect(stats.byType).toEqual({});
      expect(stats.byAuthor).toEqual({});
      expect(stats.totalAttachments).toBe(0);
      expect(stats.averageLength).toBe(0);
      expect(stats.mostActiveAuthor).toBe('');
      expect(stats.mostCommonType).toBe(WorkNoteType.GENERAL);
    });

    it('groups notes by date correctly', () => {
      const stats = workOrderNotesService.getNotesStatistics(mockNotes);
      
      const expectedDate = new Date('2024-01-15T10:00:00Z').toDateString();
      expect(stats.byDate[expectedDate]).toBe(3); // All notes are on the same date
    });

    it('handles notes without attachments', () => {
      const notesWithoutAttachments = mockNotes.map(note => ({
        ...note,
        attachments: undefined
      }));
      
      const stats = workOrderNotesService.getNotesStatistics(notesWithoutAttachments);
      expect(stats.totalAttachments).toBe(0);
    });
  });

  describe('prepareExportData', () => {
    it('sorts notes by creation date', () => {
      // Create notes with different dates
      const unsortedNotes = [
        { ...mockNotes[2], createdAt: new Date('2024-01-15T12:00:00Z') },
        { ...mockNotes[0], createdAt: new Date('2024-01-15T10:00:00Z') },
        { ...mockNotes[1], createdAt: new Date('2024-01-15T11:00:00Z') }
      ];

      // Use reflection to access private method for testing
      const service = workOrderNotesService as any;
      const exportData = service.prepareExportData('wo1', unsortedNotes, 'Test');

      expect(exportData.notes[0].createdAt.getTime()).toBeLessThan(
        exportData.notes[1].createdAt.getTime()
      );
      expect(exportData.notes[1].createdAt.getTime()).toBeLessThan(
        exportData.notes[2].createdAt.getTime()
      );
    });

    it('includes work order metadata', () => {
      const service = workOrderNotesService as any;
      const exportData = service.prepareExportData('wo1', mockNotes, 'Test Work Order');

      expect(exportData.workOrderId).toBe('wo1');
      expect(exportData.workOrderTitle).toBe('Test Work Order');
      expect(exportData.exportDate).toBeInstanceOf(Date);
    });

    it('calculates summary statistics correctly', () => {
      const service = workOrderNotesService as any;
      const exportData = service.prepareExportData('wo1', mockNotes);

      expect(exportData.summary.totalNotes).toBe(3);
      expect(exportData.summary.notesByType[WorkNoteType.OBSERVATION]).toBe(1);
      expect(exportData.summary.notesByAuthor['john.doe']).toBe(2);
      expect(exportData.summary.totalAttachments).toBe(1);
    });
  });

  describe('File Download', () => {
    it('creates download link with correct attributes', async () => {
      const createElementSpy = jest.spyOn(document, 'createElement');
      const appendChildSpy = jest.spyOn(document.body, 'appendChild');
      const removeChildSpy = jest.spyOn(document.body, 'removeChild');
      
      const mockLink = {
        href: '',
        download: '',
        click: jest.fn(),
        style: {}
      };
      createElementSpy.mockReturnValue(mockLink as any);

      await workOrderNotesService.exportNotes(
        'wo1',
        mockNotes,
        { format: 'csv', includeAttachments: true }
      );

      expect(appendChildSpy).toHaveBeenCalledWith(mockLink);
      expect(mockLink.click).toHaveBeenCalled();
      expect(removeChildSpy).toHaveBeenCalledWith(mockLink);
    });

    it('cleans up blob URL after download', async () => {
      const revokeObjectURLSpy = jest.spyOn(URL, 'revokeObjectURL');
      
      await workOrderNotesService.exportNotes(
        'wo1',
        mockNotes,
        { format: 'csv', includeAttachments: true }
      );

      // Wait for cleanup timeout
      await new Promise(resolve => setTimeout(resolve, 1100));
      
      expect(revokeObjectURLSpy).toHaveBeenCalledWith('mock-url');
    });
  });

  describe('Date Formatting', () => {
    it('formats dates correctly for filenames', () => {
      const service = workOrderNotesService as any;
      const testDate = new Date('2024-01-15T10:30:00Z');
      const formatted = service.formatDateForFilename(testDate);
      
      expect(formatted).toBe('2024-01-15');
    });
  });

  describe('Content Generation', () => {
    it('generates HTML content for PDF export', () => {
      const service = workOrderNotesService as any;
      const exportData = service.prepareExportData('wo1', mockNotes, 'Test Work Order');
      const htmlContent = service.generatePDFContent(exportData);

      expect(htmlContent).toContain('Test Work Order');
      expect(htmlContent).toContain('Initial observation about the equipment');
      expect(htmlContent).toContain('john.doe');
      expect(htmlContent).toContain('OBSERVATION');
    });

    it('includes CSS styles in PDF HTML', () => {
      const service = workOrderNotesService as any;
      const exportData = service.prepareExportData('wo1', mockNotes);
      const htmlContent = service.generatePDFContent(exportData);

      expect(htmlContent).toContain('<style>');
      expect(htmlContent).toContain('font-family: Arial');
      expect(htmlContent).toContain('@media print');
    });

    it('handles notes without attachments in HTML generation', () => {
      const notesWithoutAttachments = mockNotes.map(note => ({
        ...note,
        attachments: []
      }));
      
      const service = workOrderNotesService as any;
      const exportData = service.prepareExportData('wo1', notesWithoutAttachments);
      const htmlContent = service.generatePDFContent(exportData);

      expect(htmlContent).toContain('Found an issue with the motor');
      expect(exportData.summary.totalAttachments).toBe(0);
    });
  });
});