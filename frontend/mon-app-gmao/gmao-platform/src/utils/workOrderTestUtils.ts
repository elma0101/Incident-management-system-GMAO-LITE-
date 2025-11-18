// Work Order Testing Utilities
// Helper functions and scenarios for testing work order management features

import mockData, { 
  mockWorkOrders, 
  mockTechnicians, 
  mockTimeSessions,
  mockMaterialConsumption,
  mockNotifications
} from '../data/workOrderMockData';
import { WorkOrder, WorkOrderStatus, Priority, TimeSession } from '../types';

// Test Scenarios for different work order states and workflows

export const testScenarios = {
  // Scenario 1: Manager assigning new work order
  newWorkOrderAssignment: {
    description: 'Test work order assignment workflow',
    availableTechnicians: mockTechnicians.filter(t => t.isAvailable),
    overloadedTechnicians: mockTechnicians.filter(t => !t.isAvailable),
    sampleWorkOrder: {
      title: 'Test HVAC Maintenance',
      description: 'Replace air filters and check system performance',
      equipment: 'HVAC Unit AC-101',
      location: 'Building A - Floor 3',
      priority: Priority.STANDARD,
      estimatedDuration: 120,
      requiredMaterials: mockData.materialRequirements.slice(3, 5) // HVAC materials
    }
  },

  // Scenario 2: Technician starting work
  startingWork: {
    description: 'Test work order execution start',
    workOrder: mockWorkOrders.find(wo => wo.status === WorkOrderStatus.ASSIGNED),
    technician: mockTechnicians[3], // Lisa Rodriguez
    expectedActions: [
      'Start time tracking',
      'Change status to IN_PROGRESS',
      'Send notification to manager'
    ]
  },

  // Scenario 3: Active work with time tracking
  activeWork: {
    description: 'Test active work order with time tracking',
    workOrder: mockWorkOrders.find(wo => wo.status === WorkOrderStatus.IN_PROGRESS),
    activeSession: mockTimeSessions.find(s => s.isActive),
    technician: mockTechnicians[1], // Sarah Johnson
    availableActions: [
      'Pause work',
      'Add notes',
      'Consume materials',
      'Take photos',
      'Complete work'
    ]
  },

  // Scenario 4: Material consumption
  materialConsumption: {
    description: 'Test material consumption workflow',
    workOrder: mockWorkOrders[1], // HVAC repair
    availableMaterials: mockData.inventoryItems.filter(item => item.category === 'HVAC'),
    lowStockMaterials: mockData.inventoryItems.filter(item => item.currentStock <= item.minStock),
    consumptionExample: {
      materialId: 'mat-004',
      quantityToConsume: 2,
      expectedInventoryUpdate: 46 // 48 - 2
    }
  },

  // Scenario 5: Work completion with signatures
  workCompletion: {
    description: 'Test work completion and signature workflow',
    workOrder: mockWorkOrders[0], // Completed electrical work
    requiredSignatures: [
      { type: 'technician_completion', signer: 'John Adams' },
      { type: 'supervisor_approval', signer: 'Robert Smith' }
    ],
    completionData: {
      totalTime: 405, // minutes
      efficiency: 119, // percentage
      qualityRating: 5,
      notes: 'Work completed successfully, all systems tested'
    }
  },

  // Scenario 6: Overdue work orders
  overdueWorkOrders: {
    description: 'Test overdue work order handling',
    overdueOrders: mockWorkOrders.filter(wo => 
      wo.dueDate < new Date() && wo.status !== WorkOrderStatus.COMPLETED
    ),
    notificationTriggers: [
      'Send overdue notification to manager',
      'Highlight in dashboard',
      'Update priority if needed'
    ]
  },

  // Scenario 7: Performance monitoring
  performanceMonitoring: {
    description: 'Test technician performance tracking',
    topPerformer: mockData.technicianPerformance[1], // Sarah Johnson
    needsImprovement: mockData.technicianPerformance[0], // John Adams (has rework)
    metrics: [
      'Completion rate',
      'Average time',
      'Quality rating',
      'Material accuracy'
    ]
  }
};

// Mock API responses for testing
export const mockApiResponses = {
  // Work order assignment
  assignWorkOrder: (workOrderData: any) => ({
    success: true,
    data: {
      id: `wo-${Date.now()}`,
      ...workOrderData,
      status: WorkOrderStatus.ASSIGNED,
      assignedAt: new Date(),
      createdAt: new Date()
    }
  }),

  // Time tracking
  startTimeSession: (workOrderId: string, technicianId: string) => ({
    success: true,
    data: {
      id: `session-${Date.now()}`,
      workOrderId,
      technicianId,
      startTime: new Date(),
      isActive: true,
      totalDuration: 0
    }
  }),

  pauseTimeSession: (sessionId: string, reason?: string) => ({
    success: true,
    data: {
      sessionId,
      pausedAt: new Date(),
      pauseReason: reason,
      isActive: false
    }
  }),

  // Material consumption
  consumeMaterial: (consumptionData: any) => ({
    success: true,
    data: {
      id: `cons-${Date.now()}`,
      ...consumptionData,
      consumedAt: new Date(),
      cost: consumptionData.quantity * 12.99 // Mock cost calculation
    },
    inventoryUpdate: {
      materialId: consumptionData.materialId,
      newStock: 46 // Mock updated stock
    }
  }),

  // Digital signature
  captureSignature: (signatureData: any) => ({
    success: true,
    data: {
      id: `sig-${Date.now()}`,
      ...signatureData,
      timestamp: new Date(),
      verified: true
    }
  }),

  // Work order completion
  completeWorkOrder: (workOrderId: string, completionData: any) => ({
    success: true,
    data: {
      workOrderId,
      status: WorkOrderStatus.COMPLETED,
      completedAt: new Date(),
      ...completionData
    }
  })
};

// Test data generators
export const generateTestWorkOrder = (overrides: Partial<WorkOrder> = {}): WorkOrder => {
  const baseWorkOrder: WorkOrder = {
    id: `wo-test-${Date.now()}`,
    taskId: `task-test-${Date.now()}`,
    technicianId: 'tech-001',
    assignedBy: 'manager-001',
    assignedAt: new Date(),
    dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
    priority: Priority.STANDARD,
    status: WorkOrderStatus.ASSIGNED,
    
    title: 'Test Work Order',
    description: 'This is a test work order for development',
    equipment: 'Test Equipment',
    location: 'Test Location',
    estimatedDuration: 120,
    
    timeTracking: [],
    materialConsumption: [],
    notes: [],
    attachments: [],
    signatures: []
  };

  return { ...baseWorkOrder, ...overrides };
};

export const generateTestTimeSession = (workOrderId: string, isActive: boolean = false): TimeSession => {
  return {
    id: `session-test-${Date.now()}`,
    workOrderId,
    technicianId: 'tech-001',
    startTime: new Date(),
    endTime: isActive ? undefined : new Date(Date.now() + 2 * 60 * 60 * 1000),
    pausedTime: 0,
    totalDuration: isActive ? 120 : 120,
    isActive
  };
};

// Validation helpers
export const validateWorkOrderData = (workOrder: WorkOrder): string[] => {
  const errors: string[] = [];
  
  if (!workOrder.title?.trim()) errors.push('Title is required');
  if (!workOrder.technicianId) errors.push('Technician assignment is required');
  if (!workOrder.dueDate) errors.push('Due date is required');
  if (workOrder.estimatedDuration <= 0) errors.push('Estimated duration must be positive');
  
  return errors;
};

export const validateTimeSession = (session: TimeSession): string[] => {
  const errors: string[] = [];
  
  if (!session.workOrderId) errors.push('Work order ID is required');
  if (!session.technicianId) errors.push('Technician ID is required');
  if (!session.startTime) errors.push('Start time is required');
  if (session.endTime && session.endTime <= session.startTime) {
    errors.push('End time must be after start time');
  }
  
  return errors;
};

// Performance calculation helpers
export const calculateEfficiency = (estimatedDuration: number, actualDuration: number): number => {
  return Math.round((estimatedDuration / actualDuration) * 100);
};

export const calculateCompletionRate = (completed: number, total: number): number => {
  return Math.round((completed / total) * 100);
};

// Test state management
export class WorkOrderTestState {
  private workOrders: WorkOrder[] = [...mockWorkOrders];
  private timeSessions: TimeSession[] = [...mockTimeSessions];
  
  getWorkOrders(): WorkOrder[] {
    return this.workOrders;
  }
  
  addWorkOrder(workOrder: WorkOrder): void {
    this.workOrders.push(workOrder);
  }
  
  updateWorkOrderStatus(id: string, status: WorkOrderStatus): void {
    const workOrder = this.workOrders.find(wo => wo.id === id);
    if (workOrder) {
      workOrder.status = status;
      if (status === WorkOrderStatus.COMPLETED) {
        workOrder.completedAt = new Date();
      }
    }
  }
  
  startTimeSession(workOrderId: string, technicianId: string): TimeSession {
    const session = generateTestTimeSession(workOrderId, true);
    session.technicianId = technicianId;
    this.timeSessions.push(session);
    return session;
  }
  
  endTimeSession(sessionId: string): void {
    const session = this.timeSessions.find(s => s.id === sessionId);
    if (session) {
      session.endTime = new Date();
      session.isActive = false;
      session.totalDuration = Math.floor(
        (session.endTime.getTime() - session.startTime.getTime()) / (1000 * 60)
      );
    }
  }
  
  reset(): void {
    this.workOrders = [...mockWorkOrders];
    this.timeSessions = [...mockTimeSessions];
  }
}

// Export test utilities
export default {
  testScenarios,
  mockApiResponses,
  generateTestWorkOrder,
  generateTestTimeSession,
  validateWorkOrderData,
  validateTimeSession,
  calculateEfficiency,
  calculateCompletionRate,
  WorkOrderTestState
};