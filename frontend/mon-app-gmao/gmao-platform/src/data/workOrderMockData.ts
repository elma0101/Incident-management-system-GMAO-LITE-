// Mock data for Work Order Management testing
// This file contains comprehensive test data for all work order features

import { 
  WorkOrder, 
  TimeSession, 
  MaterialConsumption, 
  MaterialRequirement,
  DigitalSignature, 
  WorkNote,
  TechnicianPerformance,
  WorkOrderStatus,
  Priority,
  SignatureType
} from '../types';

// Mock Technicians
export const mockTechnicians = [
  {
    id: 'tech-001',
    name: 'John Adams',
    username: 'jadams',
    email: 'john.adams@company.com',
    role: 'technician',
    skills: ['Electrical', 'HVAC', 'Plumbing'],
    currentWorkload: 3,
    maxWorkload: 5,
    efficiency: 92,
    isAvailable: true
  },
  {
    id: 'tech-002',
    name: 'Sarah Johnson',
    username: 'sjohnson',
    email: 'sarah.johnson@company.com',
    role: 'senior_technician',
    skills: ['Mechanical', 'Electrical', 'Safety'],
    currentWorkload: 4,
    maxWorkload: 6,
    efficiency: 88,
    isAvailable: true
  },
  {
    id: 'tech-003',
    name: 'Mike Chen',
    username: 'mchen',
    email: 'mike.chen@company.com',
    role: 'technician',
    skills: ['HVAC', 'Refrigeration'],
    currentWorkload: 5,
    maxWorkload: 5,
    efficiency: 95,
    isAvailable: false // Overloaded
  },
  {
    id: 'tech-004',
    name: 'Lisa Rodriguez',
    username: 'lrodriguez',
    email: 'lisa.rodriguez@company.com',
    role: 'technician',
    skills: ['Electrical', 'Controls', 'Programming'],
    currentWorkload: 2,
    maxWorkload: 5,
    efficiency: 90,
    isAvailable: true
  }
];

// Mock Material Requirements
export const mockMaterialRequirements: MaterialRequirement[] = [
  {
    materialId: 'mat-001',
    materialName: 'Electrical Cable 12AWG',
    requiredQuantity: 50,
    unit: 'feet',
    isOptional: false
  },
  {
    materialId: 'mat-002',
    materialName: 'Wire Nuts (Pack of 10)',
    requiredQuantity: 2,
    unit: 'pack',
    isOptional: false
  },
  {
    materialId: 'mat-003',
    materialName: 'Electrical Tape',
    requiredQuantity: 1,
    unit: 'roll',
    isOptional: true
  },
  {
    materialId: 'mat-004',
    materialName: 'HVAC Filter 20x25x1',
    requiredQuantity: 4,
    unit: 'piece',
    isOptional: false
  },
  {
    materialId: 'mat-005',
    materialName: 'Refrigerant R-410A',
    requiredQuantity: 2,
    unit: 'lbs',
    isOptional: false
  }
];

// Mock Material Consumption
export const mockMaterialConsumption: MaterialConsumption[] = [
  {
    id: 'cons-001',
    workOrderId: 'wo-001',
    materialId: 'mat-001',
    materialName: 'Electrical Cable 12AWG',
    quantityUsed: 45,
    unit: 'feet',
    warehouseId: 'wh-001',
    warehouseName: 'Main Warehouse',
    consumedAt: new Date('2024-01-15T10:30:00'),
    consumedBy: 'tech-001',
    cost: 67.50,
    notes: 'Used for main panel rewiring'
  },
  {
    id: 'cons-002',
    workOrderId: 'wo-001',
    materialId: 'mat-002',
    materialName: 'Wire Nuts (Pack of 10)',
    quantityUsed: 1,
    unit: 'pack',
    warehouseId: 'wh-001',
    warehouseName: 'Main Warehouse',
    consumedAt: new Date('2024-01-15T11:15:00'),
    consumedBy: 'tech-001',
    cost: 8.99
  }
];

// Mock Time Sessions
export const mockTimeSessions: TimeSession[] = [
  {
    id: 'session-001',
    workOrderId: 'wo-001',
    technicianId: 'tech-001',
    startTime: new Date('2024-01-15T08:00:00'),
    endTime: new Date('2024-01-15T12:00:00'),
    pausedTime: 30, // 30 minutes break
    pauseReason: 'Lunch break',
    totalDuration: 210, // 3.5 hours in minutes
    isActive: false
  },
  {
    id: 'session-002',
    workOrderId: 'wo-001',
    technicianId: 'tech-001',
    startTime: new Date('2024-01-15T13:00:00'),
    endTime: new Date('2024-01-15T16:30:00'),
    pausedTime: 15, // 15 minutes break
    pauseReason: 'Material pickup',
    totalDuration: 195, // 3.25 hours in minutes
    isActive: false
  },
  {
    id: 'session-003',
    workOrderId: 'wo-002',
    technicianId: 'tech-002',
    startTime: new Date('2024-01-16T09:00:00'),
    endTime: undefined, // Currently active
    pausedTime: 0,
    totalDuration: 120, // 2 hours so far
    isActive: true
  }
];

// Mock Work Notes
export const mockWorkNotes: WorkNote[] = [
  {
    id: 'note-001',
    workOrderId: 'wo-001',
    content: 'Found old wiring was not up to code. Replaced entire section.',
    createdAt: new Date('2024-01-15T10:45:00'),
    createdBy: 'tech-001',
    type: 'observation',
    attachments: [
      {
        id: 'att-001',
        name: 'old_wiring.jpg',
        size: 2048576,
        type: 'image/jpeg',
        url: '/uploads/old_wiring.jpg'
      }
    ]
  },
  {
    id: 'note-002',
    workOrderId: 'wo-001',
    content: 'Electrical panel upgrade completed successfully. All circuits tested.',
    createdAt: new Date('2024-01-15T16:00:00'),
    createdBy: 'tech-001',
    type: 'solution'
  },
  {
    id: 'note-003',
    workOrderId: 'wo-002',
    content: 'HVAC unit making unusual noise. Investigating possible bearing issue.',
    createdAt: new Date('2024-01-16T10:30:00'),
    createdBy: 'tech-002',
    type: 'issue'
  }
];

// Mock Digital Signatures
export const mockDigitalSignatures: DigitalSignature[] = [
  {
    id: 'sig-001',
    workOrderId: 'wo-001',
    signatureType: SignatureType.TECHNICIAN_COMPLETION,
    signerName: 'John Adams',
    signerId: 'tech-001',
    signatureData: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
    timestamp: new Date('2024-01-15T16:30:00'),
    ipAddress: '192.168.1.100',
    deviceInfo: 'iPad Pro 12.9"'
  },
  {
    id: 'sig-002',
    workOrderId: 'wo-001',
    signatureType: SignatureType.SUPERVISOR_APPROVAL,
    signerName: 'Robert Smith',
    signerId: 'sup-001',
    signatureData: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
    timestamp: new Date('2024-01-15T17:00:00'),
    ipAddress: '192.168.1.101',
    deviceInfo: 'iPhone 14 Pro'
  }
];

// Mock Work Orders
export const mockWorkOrders: WorkOrder[] = [
  {
    id: 'wo-001',
    taskId: 'task-001',
    technicianId: 'tech-001',
    assignedBy: 'manager-001',
    assignedAt: new Date('2024-01-15T07:00:00'),
    dueDate: new Date('2024-01-15T17:00:00'),
    priority: Priority.HIGH,
    status: WorkOrderStatus.COMPLETED,
    
    // Task Information
    title: 'Electrical Panel Upgrade - Building A',
    description: 'Replace outdated electrical panel in Building A main utility room. Update all circuit breakers and ensure code compliance.',
    instructions: '1. Turn off main power\n2. Remove old panel\n3. Install new 200A panel\n4. Reconnect all circuits\n5. Test all connections\n6. Update electrical drawings',
    equipment: 'Electrical Panel EP-001',
    location: 'Building A - Utility Room',
    estimatedDuration: 480, // 8 hours
    
    // Execution Data
    timeTracking: mockTimeSessions.filter(s => s.workOrderId === 'wo-001'),
    materialConsumption: mockMaterialConsumption.filter(m => m.workOrderId === 'wo-001'),
    notes: mockWorkNotes.filter(n => n.workOrderId === 'wo-001'),
    attachments: [
      {
        id: 'att-002',
        name: 'electrical_diagram.pdf',
        size: 1024000,
        type: 'application/pdf',
        url: '/uploads/electrical_diagram.pdf'
      }
    ],
    
    // Completion Data
    actualDuration: 405, // 6.75 hours
    completedAt: new Date('2024-01-15T16:30:00'),
    signatures: mockDigitalSignatures.filter(s => s.workOrderId === 'wo-001'),
    
    // Performance Metrics
    efficiency: 119, // Completed faster than estimated
    qualityRating: 5,
    customerSatisfaction: 4.8
  },
  {
    id: 'wo-002',
    taskId: 'task-002',
    technicianId: 'tech-002',
    assignedBy: 'manager-001',
    assignedAt: new Date('2024-01-16T08:00:00'),
    dueDate: new Date('2024-01-16T16:00:00'),
    priority: Priority.URGENT,
    status: WorkOrderStatus.IN_PROGRESS,
    
    // Task Information
    title: 'HVAC System Repair - Conference Room',
    description: 'Air conditioning unit in main conference room not cooling properly. Temperature readings show 78°F when set to 72°F.',
    instructions: '1. Check refrigerant levels\n2. Inspect compressor\n3. Clean condenser coils\n4. Test thermostat calibration\n5. Replace filters if needed',
    equipment: 'HVAC Unit AC-205',
    location: 'Building B - Conference Room 201',
    estimatedDuration: 240, // 4 hours
    
    // Execution Data
    timeTracking: mockTimeSessions.filter(s => s.workOrderId === 'wo-002'),
    materialConsumption: [],
    notes: mockWorkNotes.filter(n => n.workOrderId === 'wo-002'),
    attachments: [],
    
    // Completion Data (not completed yet)
    actualDuration: undefined,
    completedAt: undefined,
    signatures: [],
    
    // Performance Metrics
    efficiency: undefined,
    qualityRating: undefined,
    customerSatisfaction: undefined
  },
  {
    id: 'wo-003',
    taskId: 'task-003',
    technicianId: 'tech-004',
    assignedBy: 'manager-001',
    assignedAt: new Date('2024-01-17T09:00:00'),
    dueDate: new Date('2024-01-18T17:00:00'),
    priority: Priority.STANDARD,
    status: WorkOrderStatus.ASSIGNED,
    
    // Task Information
    title: 'Preventive Maintenance - Elevator System',
    description: 'Monthly preventive maintenance for elevator in Building C. Includes safety inspection and lubrication.',
    instructions: '1. Visual inspection of cables\n2. Test emergency systems\n3. Lubricate moving parts\n4. Check door sensors\n5. Update maintenance log',
    equipment: 'Elevator EL-301',
    location: 'Building C - Elevator Shaft',
    estimatedDuration: 180, // 3 hours
    
    // Execution Data
    timeTracking: [],
    materialConsumption: [],
    notes: [],
    attachments: [],
    
    // Completion Data
    actualDuration: undefined,
    completedAt: undefined,
    signatures: [],
    
    // Performance Metrics
    efficiency: undefined,
    qualityRating: undefined,
    customerSatisfaction: undefined
  },
  {
    id: 'wo-004',
    taskId: 'task-004',
    technicianId: 'tech-001',
    assignedBy: 'manager-002',
    assignedAt: new Date('2024-01-17T14:00:00'),
    dueDate: new Date('2024-01-19T12:00:00'),
    priority: Priority.HIGH,
    status: WorkOrderStatus.PAUSED,
    
    // Task Information
    title: 'Plumbing Repair - Restroom Leak',
    description: 'Water leak detected in second floor restroom. Possible pipe joint failure behind wall.',
    instructions: '1. Locate leak source\n2. Turn off water supply\n3. Remove wall access panel\n4. Repair or replace damaged pipe\n5. Test for leaks\n6. Restore wall access',
    equipment: 'Plumbing System PL-202',
    location: 'Building A - Floor 2 Restroom',
    estimatedDuration: 300, // 5 hours
    
    // Execution Data
    timeTracking: [
      {
        id: 'session-004',
        workOrderId: 'wo-004',
        technicianId: 'tech-001',
        startTime: new Date('2024-01-17T14:30:00'),
        endTime: new Date('2024-01-17T16:00:00'),
        pausedTime: 0,
        pauseReason: 'Waiting for parts delivery',
        totalDuration: 90,
        isActive: false
      }
    ],
    materialConsumption: [],
    notes: [
      {
        id: 'note-004',
        workOrderId: 'wo-004',
        content: 'Located leak behind wall. Need to order replacement pipe joint. Work paused until parts arrive.',
        createdAt: new Date('2024-01-17T16:00:00'),
        createdBy: 'tech-001',
        type: 'issue'
      }
    ],
    attachments: [],
    
    // Completion Data
    actualDuration: undefined,
    completedAt: undefined,
    signatures: [],
    
    // Performance Metrics
    efficiency: undefined,
    qualityRating: undefined,
    customerSatisfaction: undefined
  }
];

// Mock Technician Performance Data
export const mockTechnicianPerformance: TechnicianPerformance[] = [
  {
    technicianId: 'tech-001',
    technicianName: 'John Adams',
    period: {
      start: new Date('2024-01-01'),
      end: new Date('2024-01-31')
    },
    
    // Work Order Statistics
    totalAssigned: 15,
    totalCompleted: 13,
    totalInProgress: 1,
    totalOverdue: 1,
    
    // Time Metrics
    averageCompletionTime: 285, // minutes
    totalWorkingHours: 156,
    efficiency: 108, // 8% faster than estimated
    
    // Quality Metrics
    averageQualityRating: 4.7,
    reworkCount: 1,
    customerSatisfactionScore: 4.6,
    
    // Material Usage
    materialAccuracy: 95, // 95% accuracy in material estimates
    wastePercentage: 3.2
  },
  {
    technicianId: 'tech-002',
    technicianName: 'Sarah Johnson',
    period: {
      start: new Date('2024-01-01'),
      end: new Date('2024-01-31')
    },
    
    // Work Order Statistics
    totalAssigned: 18,
    totalCompleted: 16,
    totalInProgress: 2,
    totalOverdue: 0,
    
    // Time Metrics
    averageCompletionTime: 245,
    totalWorkingHours: 168,
    efficiency: 112, // 12% faster than estimated
    
    // Quality Metrics
    averageQualityRating: 4.9,
    reworkCount: 0,
    customerSatisfactionScore: 4.8,
    
    // Material Usage
    materialAccuracy: 98,
    wastePercentage: 1.8
  }
];

// Mock Inventory Items for Material Selection
export const mockInventoryItems = [
  {
    id: 'mat-001',
    name: 'Electrical Cable 12AWG',
    category: 'Electrical',
    unit: 'feet',
    currentStock: 500,
    minStock: 100,
    maxStock: 1000,
    unitCost: 1.35,
    warehouse: 'Main Warehouse',
    location: 'Aisle A-12'
  },
  {
    id: 'mat-002',
    name: 'Wire Nuts (Pack of 10)',
    category: 'Electrical',
    unit: 'pack',
    currentStock: 25,
    minStock: 10,
    maxStock: 50,
    unitCost: 8.99,
    warehouse: 'Main Warehouse',
    location: 'Aisle A-15'
  },
  {
    id: 'mat-003',
    name: 'Electrical Tape',
    category: 'Electrical',
    unit: 'roll',
    currentStock: 15,
    minStock: 5,
    maxStock: 30,
    unitCost: 3.50,
    warehouse: 'Main Warehouse',
    location: 'Aisle A-18'
  },
  {
    id: 'mat-004',
    name: 'HVAC Filter 20x25x1',
    category: 'HVAC',
    unit: 'piece',
    currentStock: 48,
    minStock: 20,
    maxStock: 100,
    unitCost: 12.99,
    warehouse: 'Main Warehouse',
    location: 'Aisle B-05'
  },
  {
    id: 'mat-005',
    name: 'Refrigerant R-410A',
    category: 'HVAC',
    unit: 'lbs',
    currentStock: 8,
    minStock: 5,
    maxStock: 20,
    unitCost: 45.00,
    warehouse: 'Hazmat Storage',
    location: 'Section C-01'
  }
];

// Mock Notification Data
export const mockNotifications = [
  {
    id: 'notif-001',
    type: 'work_order_assigned',
    title: 'New Work Order Assigned',
    message: 'You have been assigned work order WO-003: Preventive Maintenance - Elevator System',
    recipientId: 'tech-004',
    createdAt: new Date('2024-01-17T09:00:00'),
    isRead: false,
    workOrderId: 'wo-003'
  },
  {
    id: 'notif-002',
    type: 'work_order_completed',
    title: 'Work Order Completed',
    message: 'Work order WO-001: Electrical Panel Upgrade has been completed by John Adams',
    recipientId: 'manager-001',
    createdAt: new Date('2024-01-15T16:30:00'),
    isRead: true,
    workOrderId: 'wo-001'
  },
  {
    id: 'notif-003',
    type: 'work_order_overdue',
    title: 'Work Order Overdue',
    message: 'Work order WO-004: Plumbing Repair is overdue and requires attention',
    recipientId: 'manager-001',
    createdAt: new Date('2024-01-19T12:30:00'),
    isRead: false,
    workOrderId: 'wo-004'
  }
];

// Helper functions for testing
export const getWorkOrdersByTechnician = (technicianId: string): WorkOrder[] => {
  return mockWorkOrders.filter(wo => wo.technicianId === technicianId);
};

export const getWorkOrdersByStatus = (status: WorkOrderStatus): WorkOrder[] => {
  return mockWorkOrders.filter(wo => wo.status === status);
};

export const getActiveTimeSessions = (): TimeSession[] => {
  return mockTimeSessions.filter(session => session.isActive);
};

export const getMaterialsByCategory = (category: string) => {
  return mockInventoryItems.filter(item => item.category === category);
};

export const getUnreadNotifications = (userId: string) => {
  return mockNotifications.filter(notif => notif.recipientId === userId && !notif.isRead);
};

// Export all mock data as default
export default {
  workOrders: mockWorkOrders,
  technicians: mockTechnicians,
  timeSessions: mockTimeSessions,
  materialConsumption: mockMaterialConsumption,
  materialRequirements: mockMaterialRequirements,
  digitalSignatures: mockDigitalSignatures,
  workNotes: mockWorkNotes,
  technicianPerformance: mockTechnicianPerformance,
  inventoryItems: mockInventoryItems,
  notifications: mockNotifications
};