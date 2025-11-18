// Mock data for the GMAO platform
import { TaskStatus, TaskType, Priority, EmployeeRole } from './types';


export const mockStore = {
  user: {
    name: "Ibrahim elmahantari",
    username: "ibrahimelmao101",
    role: "Administrator" as const,
    avatar: "https://i.pravatar.cc/150?img=1"
  },
  notifications: {
    unreadCount: 2,
    hasUrgentNotification: true
  },
  currentDate: new Date('2025-01-29'),
  selectedPeriod: {
    from: new Date('2025-01-01'),
    to: new Date('2025-01-31')
  }
};

export const mockQuery = {
  tasks: [
    {
      id: "757",
      title: "CCTV camera check",
      description: "Check cables and lenses",
      status: TaskStatus.COMPLETED,
      priority: Priority.STANDARD,
      type: TaskType.PERIODIC,
      assignee: "John Adams",
      machine: "CCTV Fisheye camera (111)",
      location: "Building 1",
      scheduledDate: new Date('2025-01-29'),
      estimatedDuration: 90,
      isUrgent: false
    },
    {
      id: "764",
      title: "CCTV camera is faulty",
      description: "Urgent repair needed",
      status: TaskStatus.IN_PROGRESS,
      priority: Priority.URGENT,
      type: TaskType.URGENT,
      assignee: "John Smith",
      machine: "CCTV Fisheye camera",
      location: "Building 1",
      scheduledDate: new Date('2025-01-29'),
      estimatedDuration: 120,
      isUrgent: true
    },
    {
      id: "765",
      title: "Check CCTV camera lenses",
      description: "Regular maintenance check",
      status: TaskStatus.UPCOMING,
      priority: Priority.STANDARD,
      type: TaskType.MAINTENANCE,
      assignee: "Willie Owen",
      machine: "CCTV Fisheye camera",
      location: "Building 1",
      scheduledDate: new Date('2025-01-30'),
      estimatedDuration: 60,
      isUrgent: false
    },
    {
      id: "754",
      title: "Check electrical cables",
      description: "Inspect electrical connections",
      status: TaskStatus.FOR_CONFIRMATION,
      priority: Priority.HIGH,
      type: TaskType.MAINTENANCE,
      assignee: "Theodore Terrence",
      machine: "CCTV Fisheye camera",
      location: "Building 1",
      scheduledDate: new Date('2025-01-28'),
      estimatedDuration: 45,
      isUrgent: false
    }
  ],
  machines: [
    {
      id: "00001-a",
      name: "Machine 1 (test)",
      code: "00001-a",
      type: "CCTV",
      location: "Workshop 1 (test) > Line 1 (test)",
      status: "operational",
      downtime: 0,
      maintenanceTasks: 4
    },
    {
      id: "00002-a",
      name: "Machine 2 (test)",
      code: "00002-a",
      type: "Assembly",
      location: "Workshop 2 (test)",
      status: "maintenance",
      downtime: 0,
      maintenanceTasks: 0
    }
  ],
  employees: [
    {
      id: "1",
      name: "Ibrahim elmahantari",
      username: "ibrahimelmao101",
      role: EmployeeRole.ADMINISTRATOR,
      position: "technician",
      startedTasks: 0,
      completedTasks: 0
    },
    {
      id: "2",
      name: "John Smith (test)",
      username: "technician",
      role: EmployeeRole.TECHNICIAN,
      position: "",
      startedTasks: 0,
      completedTasks: 0
    },
    {
      id: "3",
      name: "Peter Adams (test)",
      username: "operator",
      role: EmployeeRole.OPERATOR,
      position: "",
      startedTasks: 0,
      completedTasks: 0
    }
  ],
  analytics: {
    totalDowntime: 0,
    emergencyDowntime: 0,
    preventiveDowntime: 0,
    mttr: 0,
    taskStatusCounts: {
      [TaskStatus.COMPLETED]: 0,
      [TaskStatus.DELAYED]: 0,
      [TaskStatus.FOR_CONFIRMATION]: 0,
      [TaskStatus.IN_PROGRESS]: 0,
      [TaskStatus.ON_HOLD]: 0,
      [TaskStatus.UPCOMING]: 4,
      [TaskStatus.MISSED]: 0,
      [TaskStatus.CANCELED]: 0
    }
  },
  inventory: [
    {
      id: "1",
      title: "Spare part 1",
      code: "00001-s",
      description: "",
      availableQuantity: 8,
      minimumQuantity: 10,
      warehouse: "Warehouse 1 (test)",
      area: "Rack 1-1",
      type: "Spare parts",
      unit: "Piece (p.)"
    },
    {
      id: "2", 
      title: "Spare part 2",
      code: "00002-s",
      description: "",
      availableQuantity: 120,
      minimumQuantity: 100,
      warehouse: "Warehouse 1 (test)",
      area: "",
      type: "Spare parts",
      unit: "Meter (m.)"
    },
    {
      id: "3",
      title: "Consumable 1", 
      code: "00003-s",
      description: "",
      availableQuantity: 60,
      minimumQuantity: 50,
      warehouse: "Warehouse 1 (test)",
      area: "",
      type: "Consumables",
      unit: "Liter (l.)"
    }
  ]
};

export const mockRootProps = {
  currentView: "calendar" as const,
  selectedDate: new Date('2025-01-29'),
  isLoading: false,
  error: null
};