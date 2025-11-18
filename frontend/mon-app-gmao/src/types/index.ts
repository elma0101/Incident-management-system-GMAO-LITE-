export type ID = string;

// Status and type enums
export enum WorkOrderStatus {
  DRAFT = 'draft',
  ASSIGNED = 'assigned',
  IN_PROGRESS = 'in_progress',
  PAUSED = 'paused',
  COMPLETED = 'completed',
  VERIFIED = 'verified',
  CANCELLED = 'cancelled'
}

export interface TimeSession {
  id: ID;
  workOrderId: ID;
  startTime: Date;
  endTime?: Date;
  duration?: number;
  technician: ID;
  notes?: string;
  isActive: boolean;
}

export interface DigitalSignature {
  id: ID;
  workOrderId: ID;
  signedBy: ID;
  signedAt: Date;
  signatureType: string;
  notes?: string;
}

// Material related types
export interface MaterialConsumption {
  id: ID;
  materialId: ID;
  workOrderId: ID;
  quantity: number;
  consumedAt: Date;
  consumedBy: ID;
  warehouseId: ID;
  notes?: string;
}

// Work Order related types
export interface WorkOrder {
  id: ID;
  title: string;
  description: string;
  status: WorkOrderStatus;
  priority: Priority;
  equipment: ID;
  assignedTo?: ID;
  assignedAt?: Date;
  dueDate: Date;
  estimatedDuration: number;
  location: string;
  timeTracking: TimeSession[];
  materialConsumption: MaterialConsumption[];
  signatures: DigitalSignature[];
  instructions?: string;
}

// Task status enumeration
export enum TaskStatus {
  TODO = 'todo',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  DELAYED = 'delayed',
  FOR_CONFIRMATION = 'for_confirmation',
  ON_HOLD = 'on_hold',
  UPCOMING = 'upcoming',
  MISSED = 'missed',
  CANCELED = 'canceled'
}

// Task type enumeration
export enum TaskType {
  URGENT = 'urgent',
  ONE_OFF = 'one_off',
  PERIODIC = 'periodic',
  MAINTENANCE = 'maintenance',
  STOPPED_BY_OPERATOR = 'stopped_by_operator'
}

// Priority levels
export enum Priority {
  STANDARD = 'standard',
  HIGH = 'high',
  URGENT = 'urgent'
}

// Employee roles
export enum EmployeeRole {
  ADMINISTRATOR = 'administrator',
  TECHNICIAN = 'technician',
  OPERATOR = 'operator'
}

// Navigation sections
export enum NavigationSection {
  CALENDAR = 'calendar',
  WORK_CARDS = 'work_cards',
  TASKS = 'tasks',
  MACHINES = 'machines',
  ASSETS = 'assets',
  INVENTORY = 'inventory',
  REPORTS = 'reports',
  ADMINISTRATION = 'administration',
  ANALYTICS = 'analytics'
}

// Props types (data passed to components)
export interface TaskProps {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  type: TaskType;
  assignee: string;
  machine: string;
  location: string;
  scheduledDate: Date;
  estimatedDuration: number;
  isUrgent: boolean;
}

export interface MachineProps {
  id: ID;
  name: string;
  code: string;
  type: string;
  location: string;
  status: string;
  manufacturer: string;
  model: string;
  lastMaintenance: Date;
  nextMaintenance: Date;
  efficiency: number;
  downtime: number;
  alerts: string[];
  maintenanceTasks: TaskProps[];
}

export interface EmployeeProps {
  id: ID;
  name: string;
  username: string;
  email: string;
  role: EmployeeRole;
  position: string;
  isActive: boolean;
  specializations: string[];
  certifications: string[];
  experience: number;
  activeTasks: TaskProps[];
  completedTasks: TaskProps[];
  efficiency?: number;
}

// Store types (global state data)
export interface UserState {
  name: string;
  username: string;
  role: string;
  avatar: string;
}

export interface NotificationState {
  unreadCount: number;
  hasUrgentNotification: boolean;
}

export interface AppState {
  user: UserState;
  notifications: NotificationState;
  currentDate: Date;
  selectedPeriod: {
    from: Date;
    to: Date;
  };
}

// Query types (API response data)
export interface TasksResponse {
  tasks: TaskProps[];
  total: number;
  page: number;
  limit: number;
}

export interface MachinesResponse {
  machines: MachineProps[];
  total: number;
  page: number;
  limit: number;
}

export interface AnalyticsResponse {
  totalDowntime: number;
  emergencyDowntime: number;
  preventiveDowntime: number;
  mttr: number;
  taskStatusCounts: Record<TaskStatus, number>;
}