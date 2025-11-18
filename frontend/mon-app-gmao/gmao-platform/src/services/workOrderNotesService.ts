import { WorkNote, WorkNoteType } from '../types';

export interface NotesExportOptions {
  format: 'pdf' | 'csv' | 'json' | 'txt';
  includeAttachments: boolean;
  dateRange?: {
    start: Date;
    end: Date;
  };
  noteTypes?: WorkNoteType[];
  authors?: string[];
}

export interface NotesExportData {
  workOrderId: string;
  workOrderTitle?: string;
  exportDate: Date;
  notes: WorkNote[];
  summary: {
    totalNotes: number;
    notesByType: Record<WorkNoteType, number>;
    notesByAuthor: Record<string, number>;
    totalAttachments: number;
  };
}

class WorkOrderNotesService {
  /**
   * Export work order notes in various formats
   */
  async exportNotes(
    workOrderId: string,
    notes: WorkNote[],
    options: NotesExportOptions,
    workOrderTitle?: string
  ): Promise<void> {
    const exportData = this.prepareExportData(workOrderId, notes, workOrderTitle);
    
    switch (options.format) {
      case 'pdf':
        await this.exportToPDF(exportData, options);
        break;
      case 'csv':
        await this.exportToCSV(exportData, options);
        break;
      case 'json':
        await this.exportToJSON(exportData, options);
        break;
      case 'txt':
        await this.exportToText(exportData, options);
        break;
      default:
        throw new Error(`Unsupported export format: ${options.format}`);
    }
  }

  /**
   * Prepare data for export
   */
  private prepareExportData(
    workOrderId: string,
    notes: WorkNote[],
    workOrderTitle?: string
  ): NotesExportData {
    // Calculate summary statistics
    const notesByType = notes.reduce((acc, note) => {
      acc[note.type] = (acc[note.type] || 0) + 1;
      return acc;
    }, {} as Record<WorkNoteType, number>);

    const notesByAuthor = notes.reduce((acc, note) => {
      acc[note.createdBy] = (acc[note.createdBy] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const totalAttachments = notes.reduce((acc, note) => {
      return acc + (note.attachments?.length || 0);
    }, 0);

    return {
      workOrderId,
      workOrderTitle,
      exportDate: new Date(),
      notes: notes.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime()),
      summary: {
        totalNotes: notes.length,
        notesByType,
        notesByAuthor,
        totalAttachments
      }
    };
  }

  /**
   * Export to PDF format
   */
  private async exportToPDF(data: NotesExportData, options: NotesExportOptions): Promise<void> {
    // Create PDF content
    const content = this.generatePDFContent(data);
    
    // Create blob and download
    const blob = new Blob([content], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    
    // Open in new window for printing to PDF
    const printWindow = window.open(url, '_blank');
    if (printWindow) {
      printWindow.onload = () => {
        printWindow.print();
      };
    }
    
    // Clean up
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /**
   * Generate HTML content for PDF export
   */
  private generatePDFContent(data: NotesExportData): string {
    const { workOrderId, workOrderTitle, exportDate, notes, summary } = data;
    
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Work Order Notes - ${workOrderId}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          .header { border-bottom: 2px solid #333; padding-bottom: 10px; margin-bottom: 20px; }
          .summary { background: #f5f5f5; padding: 15px; margin-bottom: 20px; border-radius: 5px; }
          .note { border: 1px solid #ddd; margin-bottom: 15px; padding: 15px; border-radius: 5px; }
          .note-header { display: flex; justify-content: space-between; margin-bottom: 10px; }
          .note-type { padding: 3px 8px; border-radius: 3px; font-size: 12px; font-weight: bold; }
          .note-type.general { background: #e3f2fd; color: #1976d2; }
          .note-type.observation { background: #e8f5e8; color: #388e3c; }
          .note-type.issue { background: #ffebee; color: #d32f2f; }
          .note-type.solution { background: #f3e5f5; color: #7b1fa2; }
          .note-content { margin: 10px 0; white-space: pre-wrap; }
          .note-meta { font-size: 12px; color: #666; border-top: 1px solid #eee; padding-top: 10px; }
          .attachments { margin-top: 10px; }
          .attachment { display: inline-block; margin-right: 10px; padding: 2px 6px; background: #f0f0f0; border-radius: 3px; font-size: 11px; }
          @media print {
            body { margin: 0; }
            .note { page-break-inside: avoid; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Work Order Notes Report</h1>
          <p><strong>Work Order:</strong> ${workOrderId}${workOrderTitle ? ` - ${workOrderTitle}` : ''}</p>
          <p><strong>Export Date:</strong> ${exportDate.toLocaleString()}</p>
        </div>
        
        <div class="summary">
          <h2>Summary</h2>
          <p><strong>Total Notes:</strong> ${summary.totalNotes}</p>
          <p><strong>Total Attachments:</strong> ${summary.totalAttachments}</p>
          <p><strong>Notes by Type:</strong></p>
          <ul>
            ${Object.entries(summary.notesByType).map(([type, count]) => 
              `<li>${type.replace('_', ' ')}: ${count}</li>`
            ).join('')}
          </ul>
          <p><strong>Notes by Author:</strong></p>
          <ul>
            ${Object.entries(summary.notesByAuthor).map(([author, count]) => 
              `<li>${author}: ${count}</li>`
            ).join('')}
          </ul>
        </div>
        
        <div class="notes">
          <h2>Notes</h2>
          ${notes.map(note => `
            <div class="note">
              <div class="note-header">
                <span class="note-type ${note.type}">${note.type.replace('_', ' ').toUpperCase()}</span>
                <span>${note.createdAt.toLocaleString()}</span>
              </div>
              <div class="note-content">${note.content}</div>
              ${note.attachments && note.attachments.length > 0 ? `
                <div class="attachments">
                  <strong>Attachments:</strong>
                  ${note.attachments.map(att => `<span class="attachment">${att.name}</span>`).join('')}
                </div>
              ` : ''}
              <div class="note-meta">
                <strong>Author:</strong> ${note.createdBy}
              </div>
            </div>
          `).join('')}
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Export to CSV format
   */
  private async exportToCSV(data: NotesExportData, options: NotesExportOptions): Promise<void> {
    const headers = [
      'Date',
      'Time',
      'Author',
      'Type',
      'Content',
      'Attachments Count',
      'Attachment Names'
    ];

    const rows = data.notes.map(note => [
      note.createdAt.toLocaleDateString(),
      note.createdAt.toLocaleTimeString(),
      note.createdBy,
      note.type.replace('_', ' '),
      `"${note.content.replace(/"/g, '""')}"`, // Escape quotes
      note.attachments?.length || 0,
      note.attachments?.map(att => att.name).join('; ') || ''
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    this.downloadFile(
      csvContent,
      `work-order-notes-${data.workOrderId}-${this.formatDateForFilename(data.exportDate)}.csv`,
      'text/csv'
    );
  }

  /**
   * Export to JSON format
   */
  private async exportToJSON(data: NotesExportData, options: NotesExportOptions): Promise<void> {
    const jsonContent = JSON.stringify(data, null, 2);
    
    this.downloadFile(
      jsonContent,
      `work-order-notes-${data.workOrderId}-${this.formatDateForFilename(data.exportDate)}.json`,
      'application/json'
    );
  }

  /**
   * Export to plain text format
   */
  private async exportToText(data: NotesExportData, options: NotesExportOptions): Promise<void> {
    const { workOrderId, workOrderTitle, exportDate, notes, summary } = data;
    
    const content = [
      `WORK ORDER NOTES REPORT`,
      `========================`,
      ``,
      `Work Order: ${workOrderId}${workOrderTitle ? ` - ${workOrderTitle}` : ''}`,
      `Export Date: ${exportDate.toLocaleString()}`,
      ``,
      `SUMMARY`,
      `-------`,
      `Total Notes: ${summary.totalNotes}`,
      `Total Attachments: ${summary.totalAttachments}`,
      ``,
      `Notes by Type:`,
      ...Object.entries(summary.notesByType).map(([type, count]) => 
        `  - ${type.replace('_', ' ')}: ${count}`
      ),
      ``,
      `Notes by Author:`,
      ...Object.entries(summary.notesByAuthor).map(([author, count]) => 
        `  - ${author}: ${count}`
      ),
      ``,
      `NOTES`,
      `-----`,
      ``,
      ...notes.map(note => [
        `[${note.type.replace('_', ' ').toUpperCase()}] ${note.createdAt.toLocaleString()}`,
        `Author: ${note.createdBy}`,
        ``,
        note.content,
        ``,
        ...(note.attachments && note.attachments.length > 0 ? [
          `Attachments: ${note.attachments.map(att => att.name).join(', ')}`,
          ``
        ] : []),
        `${'='.repeat(50)}`,
        ``
      ]).flat()
    ].join('\n');

    this.downloadFile(
      content,
      `work-order-notes-${data.workOrderId}-${this.formatDateForFilename(data.exportDate)}.txt`,
      'text/plain'
    );
  }

  /**
   * Download file helper
   */
  private downloadFile(content: string, filename: string, mimeType: string): void {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // Clean up
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /**
   * Format date for filename
   */
  private formatDateForFilename(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  /**
   * Search notes by content
   */
  searchNotes(notes: WorkNote[], searchTerm: string): WorkNote[] {
    if (!searchTerm.trim()) return notes;
    
    const term = searchTerm.toLowerCase();
    return notes.filter(note =>
      note.content.toLowerCase().includes(term) ||
      note.createdBy.toLowerCase().includes(term) ||
      note.type.toLowerCase().includes(term)
    );
  }

  /**
   * Filter notes by criteria
   */
  filterNotes(
    notes: WorkNote[],
    filters: {
      types?: WorkNoteType[];
      authors?: string[];
      dateRange?: { start: Date; end: Date };
      hasAttachments?: boolean;
    }
  ): WorkNote[] {
    let filtered = [...notes];

    if (filters.types && filters.types.length > 0) {
      filtered = filtered.filter(note => filters.types!.includes(note.type));
    }

    if (filters.authors && filters.authors.length > 0) {
      filtered = filtered.filter(note => filters.authors!.includes(note.createdBy));
    }

    if (filters.dateRange) {
      filtered = filtered.filter(note =>
        note.createdAt >= filters.dateRange!.start &&
        note.createdAt <= filters.dateRange!.end
      );
    }

    if (filters.hasAttachments !== undefined) {
      filtered = filtered.filter(note =>
        filters.hasAttachments
          ? note.attachments && note.attachments.length > 0
          : !note.attachments || note.attachments.length === 0
      );
    }

    return filtered;
  }

  /**
   * Get notes statistics
   */
  getNotesStatistics(notes: WorkNote[]) {
    const stats = {
      total: notes.length,
      byType: {} as Record<WorkNoteType, number>,
      byAuthor: {} as Record<string, number>,
      byDate: {} as Record<string, number>,
      totalAttachments: 0,
      averageLength: 0,
      mostActiveAuthor: '',
      mostCommonType: WorkNoteType.GENERAL
    };

    if (notes.length === 0) return stats;

    // Calculate statistics
    let totalLength = 0;
    const typeCount = {} as Record<WorkNoteType, number>;
    const authorCount = {} as Record<string, number>;
    const dateCount = {} as Record<string, number>;

    notes.forEach(note => {
      // Type statistics
      typeCount[note.type] = (typeCount[note.type] || 0) + 1;
      
      // Author statistics
      authorCount[note.createdBy] = (authorCount[note.createdBy] || 0) + 1;
      
      // Date statistics
      const dateKey = note.createdAt.toDateString();
      dateCount[dateKey] = (dateCount[dateKey] || 0) + 1;
      
      // Content length
      totalLength += note.content.length;
      
      // Attachments
      stats.totalAttachments += note.attachments?.length || 0;
    });

    stats.byType = typeCount;
    stats.byAuthor = authorCount;
    stats.byDate = dateCount;
    stats.averageLength = Math.round(totalLength / notes.length);

    // Find most active author
    stats.mostActiveAuthor = Object.entries(authorCount)
      .sort(([,a], [,b]) => b - a)[0]?.[0] || '';

    // Find most common type
    stats.mostCommonType = Object.entries(typeCount)
      .sort(([,a], [,b]) => b - a)[0]?.[0] as WorkNoteType || WorkNoteType.GENERAL;

    return stats;
  }
}

export const workOrderNotesService = new WorkOrderNotesService();