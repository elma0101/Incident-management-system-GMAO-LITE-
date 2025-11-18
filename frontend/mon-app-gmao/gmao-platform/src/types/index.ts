// Task status enumeration
export enum TaskStatus {
  COMPLETED = 'completed',
  DELAYED = 'delayed',
  FOR_CONFIRMATION = 'for_confirmation',
  IN_PROGRESS = 'in_progress',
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

// Equipment status enumeration
export enum EquipmentStatus {
  OPERATIONAL = 'operational',
  MAINTENANCE = 'maintenance',
  BREAKDOWN = 'breakdown',
  STANDBY = 'standby',
  DECOMMISSIONED = 'decommissioned',
  TESTING = 'testing'
}

// Equipment criticality levels
export enum EquipmentCriticality {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

// Maintenance interval units
export enum MaintenanceIntervalUnit {
  DAYS = 'days',
  HOURS = 'hours',
  CYCLES = 'cycles'
}

// Maintenance types
export enum MaintenanceType {
  CALENDAR = 'calendar',
  USAGE = 'usage',
  CONDITION = 'condition'
}

// Equipment file categories
export enum EquipmentFileCategory {
  PHOTO = 'photo',
  MANUAL = 'manual',
  SCHEMATIC = 'schematic',
  CERTIFICATE = 'certificate',
  OTHER = 'other'
}

// Equipment alert types
export enum EquipmentAlertType {
  MAINTENANCE_DUE = 'maintenance_due',
  WARRANTY_EXPIRING = 'warranty_expiring',
  ANOMALY_DETECTED = 'anomaly_detected',
  PERFORMANCE_DEGRADED = 'performance_degraded'
}

// Alert severity levels
export enum AlertSeverity {
  INFO = 'info',
  WARNING = 'warning',
  ERROR = 'error',
  CRITICAL = 'critical'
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
  PERSONAL_WORK_CARD = 'personal_work_card',
  TASKS = 'tasks',
  MACHINES = 'machines',
  ASSETS = 'assets',
  INVENTORY = 'inventory',
  REPORTS = 'reports',
  ADMINISTRATION = 'administration',
  ANALYTICS = 'analytics'
}

// File attachment interface for task file management
export interface FileAttachment {
  id: string;
  name: string;
  size: number;
  type: string;
  url?: string;
  uploadProgress?: number;
  error?: string;
  preview?: string;
  uploadedAt?: Date;
  uploadedBy?: string;
}

// File upload interfaces for API integration
export interface FileUploadResponse {
  id: string;
  filename: string;
  original_name: string;
  size: number;
  mime_type: string;
  upload_path: string;
  is_temporary: boolean;
  uploaded_at: string;
  expires_at?: string;
}

export interface FileUploadProgress {
  loaded: number;
  total: number;
  percentage: number;
}

// Material usage interface for task materials tracking
export interface MaterialUsage {
  materialId: string;
  materialName: string;
  quantity: number;
  unit: string;
  warehouseId: string;
  warehouseName: string;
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
  dueDate?: Date;
  estimatedDuration: number;
  isUrgent: boolean;
  
  // Enhanced fields for improved task management
  attachments: FileAttachment[];
  machineDetails?: MachineProps;
  assigneeDetails?: EmployeeProps;
  workInstructions?: string;
  safetyRequirements?: string[];
  requiredSkills?: string[];
  requiredTools?: string[];
  materialsUsed?: MaterialUsage[];
  notes?: string;
}

// Task form data interface for form state management
export interface TaskFormData {
  title: string;
  description: string;
  location: string;
  machine: string;
  assignee: string;
  scheduledDate: string;
  priority: Priority;
  type: TaskType;
  isUrgent: boolean;
  attachments: FileAttachment[];
  estimatedDuration: number;
  workInstructions?: string;
  safetyRequirements?: string[];
  requiredTools?: string[];
  materialsUsed?: MaterialUsage[];
  notes?: string;
}

// Form validation state interface for validation handling
export interface FormValidationState {
  errors: Record<string, string>;
  warnings: Record<string, string>;
  isValid: boolean;
  isDirty: boolean;
}

// Equipment option interface for equipment selection dropdown
export interface EquipmentOption {
  id: string;
  name: string;
  code: string;
  location: string;
  status: string;
  type: string;
  isAvailable: boolean;
  manufacturer?: string;
  model?: string;
  lastMaintenance?: Date;
  nextMaintenance?: Date;
}

export interface MachineProps {
  id: string;
  name: string;
  code: string;
  type: string;
  location: string;
  status: EquipmentStatus;
  priority?: Priority;
  manufacturer?: string;
  model?: string;
  serialNumber?: string;
  installationDate?: Date;
  warrantyExpiry?: Date;
  lastMaintenance?: Date;
  nextMaintenance?: Date;
  efficiency?: number;
  alerts?: EquipmentAlert[];
  downtime: number;
  maintenanceTasks: number;
  // QR code related properties
  qrCodeId?: string;
  qrCodeUrl?: string;
  qrCodeCreatedAt?: Date;
  
  // Enhanced equipment fields
  description?: string;
  locationPath?: string;
  criticality?: EquipmentCriticality;
  costCenter?: string;
  assetValue?: number;
  
  // Maintenance Configuration
  maintenanceInterval?: number;
  maintenanceIntervalUnit?: MaintenanceIntervalUnit;
  maintenanceType?: MaintenanceType;
  
  // Documentation
  images?: EquipmentFile[];
  documents?: EquipmentFile[];
  mainImage?: string;
  anomaliesPossibles?: string[];
  troubleshootingGuide?: string;
  
  // Performance Metrics
  mtbf?: number; // Mean Time Between Failures
  mttr?: number; // Mean Time To Repair
  availabilityRate?: number;
  performanceScore?: number;
  
  // Audit Trail
  createdAt?: Date;
  createdBy?: string;
  updatedAt?: Date;
  updatedBy?: string;
  version?: number;
}

export interface LocationNode {
  code: string;
  nom: string;
  type?: string;
  parent_code?: string;
  path?: string;
  children?: LocationNode[];
}

export interface EmployeeProps {
  id: string;
  name: string;
  username: string;
  email?: string;
  phone?: string;
  role: EmployeeRole;
  position: string;
  department?: string;
  skills?: string[];
  certifications?: string[];
  specializations?: string[];
  hireDate?: Date;
  isActive: boolean;
  activeTasks: number;
  completedTasks: number;
  efficiency?: number;
  avatar?: string;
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

// QR Code interfaces
export interface QRCodeContent {
  machine_id: string;
  machine_code: string;
  machine_name: string;
  machine_url: string;
  generated_at: string;
  platform: string;
}

export interface QRCodeData {
  id: string;
  machineId: string;
  qrCodeUrl: string;
  qrCodeContent: string;
  createdAt: string;
  downloadUrl: string;
}

// QR Code API response types
export interface QRCodeResponse {
  id: string;
  equipment_id: string;
  qr_code_url: string;
  qr_code_content: string;
  created_at: string;
  download_url: string;
}

export interface QRCodeGenerationRequest {
  equipment_id: string;
}

export interface QRCodeError {
  error: string;
  message: string;
  details?: any;
}

// Work Order Management Types

// Work order status enumeration
export enum WorkOrderStatus {
  ASSIGNED = 'assigned',
  IN_PROGRESS = 'in_progress',
  PAUSED = 'paused',
  COMPLETED = 'completed',
  VERIFIED = 'verified',
  CANCELLED = 'cancelled'
}

// Digital signature type enumeration
export enum SignatureType {
  TECHNICIAN_COMPLETION = 'technician_completion',
  SUPERVISOR_APPROVAL = 'supervisor_approval',
  CUSTOMER_ACCEPTANCE = 'customer_acceptance'
}

// Work note type enumeration
export enum WorkNoteType {
  OBSERVATION = 'observation',
  ISSUE = 'issue',
  SOLUTION = 'solution',
  GENERAL = 'general'
}

// Time session interface for time tracking functionality
export interface TimeSession {
  id: string;
  workOrderId: string;
  technicianId: string;
  startTime: Date;
  endTime?: Date;
  pausedTime?: number;
  pauseReason?: string;
  totalDuration: number;
  isActive: boolean;
}

// Material requirement interface for work order planning
export interface MaterialRequirement {
  materialId: string;
  materialName: string;
  requiredQuantity: number;
  unit: string;
  isOptional: boolean;
}

// Material consumption interface for tracking used materials
export interface MaterialConsumption {
  id: string;
  workOrderId: string;
  materialId: string;
  materialName: string;
  quantityUsed: number;
  unit: string;
  warehouseId: string;
  warehouseName: string;
  consumedAt: Date;
  consumedBy: string;
  cost?: number;
  notes?: string;
}

// Digital signature data interface for signature capture
export interface SignatureData {
  signatureImage: string; // Base64 encoded
  signerName: string;
  signatureType: SignatureType;
}

// Digital signature interface for completed signatures
export interface DigitalSignature {
  id: string;
  workOrderId: string;
  signatureType: SignatureType;
  signerName: string;
  signerId: string;
  signatureData: string; // Base64 encoded signature image
  timestamp: Date;
  ipAddress?: string;
  deviceInfo?: string;
}

// Work note interface for documentation
export interface WorkNote {
  id: string;
  workOrderId: string;
  content: string;
  createdAt: Date;
  createdBy: string;
  type: WorkNoteType;
  attachments?: FileAttachment[];
}

// Date range interface for performance metrics
export interface DateRange {
  startDate: Date;
  endDate: Date;
}

// Technician performance interface for monitoring
export interface TechnicianPerformance {
  technicianId: string;
  technicianName: string;
  period: DateRange;
  
  // Work Order Statistics
  totalAssigned: number;
  totalCompleted: number;
  totalInProgress: number;
  totalOverdue: number;
  
  // Time Metrics
  averageCompletionTime: number;
  totalWorkingHours: number;
  efficiency: number; // Estimated vs Actual time ratio
  
  // Quality Metrics
  averageQualityRating: number;
  reworkCount: number;
  customerSatisfactionScore: number;
  
  // Material Usage
  materialAccuracy: number; // Estimated vs Actual materials
  wastePercentage: number;
}

// Work order interface with complete data structure
export interface WorkOrder {
  id: string;
  taskId: string;
  technicianId: string;
  assignedBy: string;
  assignedAt: Date;
  dueDate: Date;
  priority: Priority;
  status: WorkOrderStatus;
  
  // Task Information
  title: string;
  description: string;
  instructions?: string;
  equipment: string;
  location: string;
  estimatedDuration: number;
  
  // Execution Data
  timeTracking: TimeSession[];
  materialConsumption: MaterialConsumption[];
  notes: WorkNote[];
  attachments: FileAttachment[];
  
  // Completion Data
  actualDuration?: number;
  completedAt?: Date;
  signatures: DigitalSignature[];
  
  // Performance Metrics
  efficiency?: number;
  qualityRating?: number;
  customerSatisfaction?: number;
}

// Work order assignment interface for creating assignments
export interface WorkOrderAssignment {
  taskId: string;
  technicianId: string;
  priority: Priority;
  estimatedDuration: number;
  dueDate: Date;
  instructions?: string;
  requiredMaterials?: MaterialRequirement[];
  requiredSkills?: string[];
}

// Work order monitoring interface for dashboard
export interface WorkOrderMonitoring {
  activeOrders: WorkOrder[];
  overdueOrders: WorkOrder[];
  completedToday: number;
  averageCompletionTime: number;
  technicianPerformance: TechnicianPerformance[];
}

// Personal work card interface for technician dashboard
export interface PersonalWorkCard {
  id: string;
  taskId: string;
  title: string;
  description: string;
  priority: Priority;
  status: WorkOrderStatus;
  assignedDate: Date;
  dueDate: Date;
  estimatedDuration: number;
  actualDuration?: number;
  equipment: string;
  location: string;
  instructions?: string;
  requiredMaterials: MaterialRequirement[];
  timeTracking: TimeSession[];
  materialConsumption: MaterialConsumption[];
  notes: WorkNote[];
  signatures: DigitalSignature[];
}

// Signature requirement interface for validation
export interface SignatureRequirement {
  signatureType: SignatureType;
  required: boolean;
  signerRole?: EmployeeRole;
  description?: string;
}

// Inventory Management Types

// Inventory item interface
export interface InventoryItem {
  id: string;
  title: string;
  code: string;
  description: string;
  availableQuantity: number;
  reservedQuantity: number;
  minimumQuantity: number;
  maximumQuantity?: number;
  warehouse: string;
  warehouseId: string;
  area: string;
  type: string;
  unit: string;
  cost?: number;
  supplier?: string;
  lastUpdated: Date;
  isActive: boolean;
}

// Material availability interface
export interface MaterialAvailability {
  materialId: string;
  warehouseId: string;
  available: boolean;
  currentQuantity: number;
  reservedQuantity: number;
  availableQuantity: number;
  minimumQuantity: number;
  unit: string;
  lastChecked: Date;
}

// Material reservation interface
export interface MaterialReservation {
  id: string;
  materialId: string;
  materialName: string;
  quantity: number;
  unit: string;
  warehouseId: string;
  warehouseName: string;
  workOrderId: string;
  reservedBy: string;
  reservedAt: Date;
  expiresAt: Date;
  status: 'active' | 'consumed' | 'released' | 'expired';
  notes?: string;
}

// Material return interface
export interface MaterialReturn {
  id: string;
  materialId: string;
  materialName: string;
  quantity: number;
  unit: string;
  warehouseId: string;
  warehouseName: string;
  workOrderId: string;
  returnedBy: string;
  returnedAt: Date;
  reason?: string;
  condition: 'good' | 'damaged' | 'expired';
  notes?: string;
}

// Inventory adjustment interface
export interface InventoryAdjustment {
  id: string;
  materialId: string;
  materialName: string;
  warehouseId: string;
  warehouseName: string;
  previousQuantity: number;
  newQuantity: number;
  adjustment: number;
  reason: string;
  adjustmentType: 'manual' | 'consumption' | 'return' | 'reservation' | 'correction';
  updatedBy: string;
  updatedAt: Date;
  notes?: string;
}

// Warehouse interface
export interface Warehouse {
  id: string;
  name: string;
  code: string;
  location: string;
  type: 'main' | 'satellite' | 'mobile';
  isActive: boolean;
  manager?: string;
  capacity?: number;
  areas: WarehouseArea[];
}

// Warehouse area interface
export interface WarehouseArea {
  id: string;
  name: string;
  code: string;
  warehouseId: string;
  type: 'rack' | 'shelf' | 'bin' | 'floor';
  capacity?: number;
  isActive: boolean;
}

// Performance Tracking Types

// Work order metrics interface for individual work order performance
export interface WorkOrderMetrics {
  workOrderId: string;
  completionTime: number;
  estimatedTime: number;
  efficiency: number;
  qualityRating?: number;
  customerSatisfaction?: number;
  materialAccuracy: number;
  wastePercentage: number;
  reworkRequired: boolean;
  completedOnTime: boolean;
  delayReason?: string;
}

// Performance report interface for generating reports
export interface PerformanceReport {
  id: string;
  reportType: 'technician' | 'team' | 'department' | 'overall';
  period: DateRange;
  generatedAt: Date;
  generatedBy: string;
  data: TechnicianPerformance[];
  summary: PerformanceSummary;
  filters?: PerformanceFilters;
}

// Performance summary interface for report summaries
export interface PerformanceSummary {
  totalWorkOrders: number;
  averageEfficiency: number;
  averageQualityRating: number;
  averageCustomerSatisfaction: number;
  totalMaterialWaste: number;
  onTimeCompletionRate: number;
  reworkRate: number;
  topPerformers: PerformerInfo[];
  improvementAreas: ImprovementArea[];
}

// Performer info interface for top performers
export interface PerformerInfo {
  technicianId: string;
  technicianName: string;
  score: number;
  metric: string;
}

// Improvement area interface for identifying areas needing attention
export interface ImprovementArea {
  area: string;
  description: string;
  impact: 'high' | 'medium' | 'low';
  recommendation: string;
}

// Performance filters interface for report filtering
export interface PerformanceFilters {
  technicianIds?: string[];
  departments?: string[];
  equipmentTypes?: string[];
  priorities?: Priority[];
  workOrderStatuses?: WorkOrderStatus[];
  minEfficiency?: number;
  maxEfficiency?: number;
}

// Performance trend interface for tracking changes over time
export interface PerformanceTrend {
  metric: string;
  periods: DateRange[];
  values: number[];
  trend: 'improving' | 'declining' | 'stable';
  changePercentage: number;
}

// Quality rating interface for work order quality assessment
export interface QualityRating {
  id: string;
  workOrderId: string;
  ratedBy: string;
  ratedAt: Date;
  overallRating: number; // 1-5 scale
  workQuality: number;
  timeliness: number;
  communication: number;
  problemSolving: number;
  comments?: string;
  followUpRequired: boolean;
}

// Customer satisfaction interface for customer feedback
export interface CustomerSatisfaction {
  id: string;
  workOrderId: string;
  customerId?: string;
  customerName?: string;
  rating: number; // 1-5 scale
  feedback?: string;
  wouldRecommend: boolean;
  submittedAt: Date;
  followUpRequested: boolean;
}

// Material usage analysis interface for tracking material efficiency
export interface MaterialUsageAnalysis {
  materialId: string;
  materialName: string;
  period: DateRange;
  totalEstimated: number;
  totalUsed: number;
  totalWasted: number;
  accuracy: number;
  wastePercentage: number;
  costImpact: number;
  workOrderCount: number;
}

// Performance alert interface for automated alerts
export interface PerformanceAlert {
  id: string;
  type: 'efficiency_drop' | 'quality_issue' | 'material_waste' | 'deadline_risk';
  severity: 'low' | 'medium' | 'high' | 'critical';
  technicianId?: string;
  workOrderId?: string;
  message: string;
  threshold: number;
  actualValue: number;
  createdAt: Date;
  acknowledged: boolean;
  acknowledgedBy?: string;
  acknowledgedAt?: Date;
}

// Equipment Management Types

// Equipment form data interface for form management
export interface EquipmentFormData {
  // Basic Information
  name: string;
  code: string;
  type: string;
  description?: string;
  
  // Location (preserves existing hierarchy)
  location: string;
  locationPath?: string;
  
  // Technical Specifications
  manufacturer?: string;
  model?: string;
  serialNumber?: string;
  installationDate?: Date;
  warrantyExpiry?: Date;
  
  // Maintenance Configuration
  maintenanceInterval?: number;
  maintenanceIntervalUnit: MaintenanceIntervalUnit;
  lastMaintenanceDate?: Date;
  nextMaintenanceDate?: Date;
  maintenanceType?: MaintenanceType;
  
  // Status and Classification
  status: EquipmentStatus;
  priority: Priority;
  criticality: EquipmentCriticality;
  
  // Documentation
  images: EquipmentFile[];
  documents: EquipmentFile[];
  anomaliesPossibles: string[];
  
  // Financial
  costCenter?: string;
  assetValue?: number;
  notes?: string;
}

// Equipment file interface for image and document management
export interface EquipmentFile extends FileAttachment {
  category: EquipmentFileCategory;
  description?: string;
  isMainImage?: boolean;
  equipmentId?: string;
}

// Maintenance record interface for equipment history
export interface MaintenanceRecord {
  id: string;
  equipmentId: string;
  date: Date;
  type: 'preventive' | 'corrective' | 'emergency';
  description: string;
  technician: string;
  technicianId: string;
  duration: number;
  cost?: number;
  partsUsed: MaterialUsage[];
  notes?: string;
  workOrderId?: string;
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
  completedAt?: Date;
  nextMaintenanceDate?: Date;
}

// Equipment alert interface for notifications and warnings
export interface EquipmentAlert {
  id: string;
  equipmentId: string;
  type: EquipmentAlertType;
  severity: AlertSeverity;
  message: string;
  description?: string;
  createdAt: Date;
  acknowledged: boolean;
  acknowledgedBy?: string;
  acknowledgedAt?: Date;
  resolvedAt?: Date;
  resolvedBy?: string;
  resolutionNotes?: string;
  threshold?: number;
  actualValue?: number;
  dueDate?: Date;
}

// Equipment detail data interface for comprehensive equipment information
export interface EquipmentDetailData {
  equipment: MachineProps;
  maintenanceHistory: MaintenanceRecord[];
  activeTasks: TaskProps[];
  alerts: EquipmentAlert[];
  images: EquipmentFile[];
  documents: EquipmentFile[];
  qrCode?: QRCodeData;
  performanceMetrics?: EquipmentPerformanceMetrics;
}

// Equipment performance metrics interface for monitoring
export interface EquipmentPerformanceMetrics {
  equipmentId: string;
  period: DateRange;
  mtbf: number; // Mean Time Between Failures (hours)
  mttr: number; // Mean Time To Repair (hours)
  availabilityRate: number; // Percentage (0-100)
  performanceScore: number; // Percentage (0-100)
  utilizationRate: number; // Percentage (0-100)
  maintenanceCost: number;
  downtimeHours: number;
  failureCount: number;
  maintenanceCount: number;
  lastCalculated: Date;
}

// Equipment action interface for UI operations
export interface EquipmentAction {
  type: 'create' | 'edit' | 'view' | 'delete' | 'duplicate';
  equipment?: MachineProps;
  callback?: (equipment: MachineProps) => void;
}

// Equipment search filters interface for advanced filtering
export interface EquipmentSearchFilters {
  searchTerm?: string;
  location?: string;
  status?: EquipmentStatus[];
  type?: string[];
  manufacturer?: string[];
  criticality?: EquipmentCriticality[];
  maintenanceStatus?: ('due' | 'overdue' | 'completed' | 'scheduled')[];
  warrantyStatus?: ('active' | 'expiring' | 'expired')[];
  dateRange?: DateRange;
  hasAlerts?: boolean;
  sortBy?: 'name' | 'code' | 'status' | 'lastMaintenance' | 'nextMaintenance' | 'criticality';
  sortOrder?: 'asc' | 'desc';
}

// Equipment validation result interface for form validation
export interface EquipmentValidationResult {
  isValid: boolean;
  errors: Record<string, string>;
  warnings: Record<string, string>;
  fieldValidation: Record<string, {
    isValid: boolean;
    error?: string;
    warning?: string;
  }>;
}

// Equipment audit log interface for change tracking
export interface EquipmentAuditLog {
  id: string;
  equipmentId: string;
  action: 'created' | 'updated' | 'deleted' | 'status_changed' | 'maintenance_scheduled';
  changes: EquipmentChangeRecord[];
  performedBy: string;
  performedAt: Date;
  reason?: string;
  ipAddress?: string;
  userAgent?: string;
}

// Equipment change record interface for detailed change tracking
export interface EquipmentChangeRecord {
  field: string;
  oldValue: any;
  newValue: any;
  changeType: 'added' | 'modified' | 'removed';
}

// Equipment import/export interfaces
export interface EquipmentImportData {
  name: string;
  code: string;
  type: string;
  location: string;
  manufacturer?: string;
  model?: string;
  serialNumber?: string;
  installationDate?: string;
  warrantyExpiry?: string;
  maintenanceInterval?: number;
  maintenanceIntervalUnit?: string;
  status?: string;
  criticality?: string;
  costCenter?: string;
  assetValue?: number;
  description?: string;
  notes?: string;
}

export interface EquipmentImportResult {
  totalRows: number;
  successCount: number;
  errorCount: number;
  warningCount: number;
  errors: EquipmentImportError[];
  warnings: EquipmentImportWarning[];
  importedEquipment: MachineProps[];
}

export interface EquipmentImportError {
  row: number;
  field?: string;
  message: string;
  data: EquipmentImportData;
}

export interface EquipmentImportWarning {
  row: number;
  field?: string;
  message: string;
  data: EquipmentImportData;
}

// Equipment template interface for standardized data entry
export interface EquipmentTemplate {
  id: string;
  name: string;
  description?: string;
  type: string;
  defaultValues: Partial<EquipmentFormData>;
  requiredFields: string[];
  optionalFields: string[];
  validationRules: Record<string, any>;
  createdBy: string;
  createdAt: Date;
  isActive: boolean;
}

// Maintenance scheduler configuration interface
export interface MaintenanceSchedulerConfig {
  equipmentId: string;
  intervalDays?: number;
  intervalHours?: number;
  intervalCycles?: number;
  lastMaintenanceDate?: Date;
  maintenanceType: MaintenanceType;
  autoSchedule: boolean;
  leadTimeDays: number;
  priority: Priority;
  estimatedDuration: number;
  requiredSkills: string[];
  requiredTools: string[];
  description?: string;
}

// Scheduled maintenance interface for automatic maintenance planning
export interface ScheduledMaintenance {
  id: string;
  equipmentId: string;
  scheduledDate: Date;
  type: 'preventive';
  priority: Priority;
  estimatedDuration: number;
  description: string;
  requiredSkills: string[];
  requiredTools: string[];
  requiredMaterials: MaterialRequirement[];
  autoGenerated: boolean;
  status: 'scheduled' | 'assigned' | 'in_progress' | 'completed' | 'cancelled';
  assignedTo?: string;
  workOrderId?: string;
  createdAt: Date;
  createdBy: string;
}

// Equipment lifecycle state interface for status management
export interface EquipmentLifecycleState {
  equipmentId: string;
  currentStatus: EquipmentStatus;
  previousStatus?: EquipmentStatus;
  statusChangedAt: Date;
  statusChangedBy: string;
  reason?: string;
  allowedTransitions: EquipmentStatus[];
  businessRules: EquipmentStatusRule[];
}

// Equipment status rule interface for business logic
export interface EquipmentStatusRule {
  fromStatus: EquipmentStatus;
  toStatus: EquipmentStatus;
  conditions: string[];
  requiredRole?: EmployeeRole;
  requiresApproval: boolean;
  notifications: string[];
}

// Equipment anomaly interface for issue tracking
export interface EquipmentAnomaly {
  id: string;
  equipmentId: string;
  title: string;
  description: string;
  symptoms: string[];
  possibleCauses: string[];
  troubleshootingSteps: TroubleshootingStep[];
  severity: AlertSeverity;
  frequency: 'rare' | 'occasional' | 'frequent' | 'constant';
  reportedBy?: string;
  reportedAt?: Date;
  resolvedAt?: Date;
  resolution?: string;
  preventiveMeasures?: string[];
}

// Troubleshooting step interface for diagnostic procedures
export interface TroubleshootingStep {
  stepNumber: number;
  title: string;
  description: string;
  expectedResult?: string;
  tools?: string[];
  safetyNotes?: string[];
  images?: string[];
  nextSteps?: {
    onSuccess?: number;
    onFailure?: number;
  };
}

// Equipment backup and restore interfaces
export interface EquipmentBackup {
  id: string;
  equipmentId: string;
  backupData: MachineProps;
  backupType: 'manual' | 'automatic' | 'pre_update';
  createdAt: Date;
  createdBy: string;
  description?: string;
  fileSize: number;
  checksum: string;
}

export interface EquipmentRestoreOperation {
  id: string;
  equipmentId: string;
  backupId: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  startedAt: Date;
  completedAt?: Date;
  performedBy: string;
  errors?: string[];
  restoredFields: string[];
}

// Equipment reporting interfaces
export interface EquipmentReport {
  id: string;
  reportType: 'inventory' | 'maintenance_costs' | 'utilization' | 'performance' | 'compliance';
  title: string;
  description?: string;
  filters: EquipmentSearchFilters;
  period: DateRange;
  generatedAt: Date;
  generatedBy: string;
  data: EquipmentReportData;
  format: 'pdf' | 'excel' | 'csv' | 'json';
  downloadUrl?: string;
}

export interface EquipmentReportData {
  summary: EquipmentReportSummary;
  details: EquipmentReportDetail[];
  charts?: EquipmentReportChart[];
  recommendations?: string[];
}

export interface EquipmentReportSummary {
  totalEquipment: number;
  operationalCount: number;
  maintenanceCount: number;
  breakdownCount: number;
  totalValue: number;
  averageAge: number;
  maintenanceCosts: number;
  downtimeHours: number;
}

export interface EquipmentReportDetail {
  equipmentId: string;
  name: string;
  code: string;
  status: EquipmentStatus;
  location: string;
  metrics: Record<string, any>;
}

export interface EquipmentReportChart {
  type: 'bar' | 'line' | 'pie' | 'scatter';
  title: string;
  data: any[];
  xAxis?: string;
  yAxis?: string;
}

// Equipment notification interfaces
export interface EquipmentNotification {
  id: string;
  equipmentId: string;
  type: 'maintenance_due' | 'warranty_expiring' | 'status_change' | 'alert_created' | 'performance_issue';
  title: string;
  message: string;
  severity: AlertSeverity;
  recipients: string[];
  channels: ('email' | 'sms' | 'push' | 'in_app')[];
  scheduledAt?: Date;
  sentAt?: Date;
  status: 'pending' | 'sent' | 'failed' | 'cancelled';
  metadata?: Record<string, any>;
}

export interface EquipmentNotificationTemplate {
  id: string;
  name: string;
  type: EquipmentNotification['type'];
  subject: string;
  bodyTemplate: string;
  channels: ('email' | 'sms' | 'push' | 'in_app')[];
  defaultRecipients: string[];
  isActive: boolean;
  variables: string[];
  createdBy: string;
  createdAt: Date;
}

// Component-specific interfaces for Equipment Management

// Equipment modal component props
export interface EquipmentModalProps {
  open: boolean;
  onClose: () => void;
  equipment?: MachineProps | null;
  mode: 'create' | 'edit' | 'view';
  onSave: (equipment: Partial<MachineProps>) => void;
}

// Equipment detail page component props
export interface EquipmentDetailPageProps {
  equipmentId: string;
}

// Image upload manager component props
export interface ImageUploadManagerProps {
  equipmentId?: string;
  images: EquipmentFile[];
  documents: EquipmentFile[];
  onImagesChange: (images: EquipmentFile[]) => void;
  onDocumentsChange: (documents: EquipmentFile[]) => void;
  maxImages?: number;
  maxDocuments?: number;
  disabled?: boolean;
}

// Equipment action type for UI operations
export interface EquipmentAction {
  type: 'create' | 'edit' | 'view' | 'delete' | 'duplicate';
  equipment?: MachineProps;
  callback?: (equipment: MachineProps) => void;
}

// Enhanced machines page state for equipment management
export interface EnhancedMachinesPageState {
  // Existing state
  selectedLocation: string;
  expanded: Record<string, boolean>;
  filters: any; // Will be properly typed when filter interfaces are defined
  qrCodeModalOpen: boolean;
  
  // New state for equipment management
  equipmentModalOpen: boolean;
  equipmentAction: EquipmentAction | null;
  selectedEquipment: MachineProps | null;
}

// Equipment Alert and Anomaly Management Types

export interface EquipmentAlert {
  id: string;
  equipmentId: string;
  type: 'maintenance_due' | 'warranty_expiring' | 'anomaly_detected' | 'performance_degraded' | 'overdue_maintenance' | 'critical_failure';
  severity: 'info' | 'warning' | 'error' | 'critical';
  title: string;
  message: string;
  description?: string;
  createdAt: Date;
  updatedAt?: Date;
  acknowledged: boolean;
  acknowledgedBy?: string;
  acknowledgedAt?: Date;
  resolved: boolean;
  resolvedBy?: string;
  resolvedAt?: Date;
  resolutionNotes?: string;
  dueDate?: Date;
  metadata?: Record<string, any>;
}

export interface EquipmentAnomaly {
  id: string;
  equipmentId: string;
  type: 'temperature' | 'vibration' | 'noise' | 'performance' | 'efficiency' | 'other';
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  detectedAt: Date;
  detectedBy?: string;
  symptoms: string[];
  possibleCauses: string[];
  recommendedActions: string[];
  status: 'active' | 'investigating' | 'resolved' | 'false_positive';
  assignedTo?: string;
  notes?: string;
}

export interface TroubleshootingStep {
  id: string;
  title: string;
  description: string;
  order: number;
  type: 'check' | 'action' | 'measurement' | 'decision';
  expectedResult?: string;
  tools?: string[];
  safetyNotes?: string[];
  nextSteps?: {
    onSuccess?: string;
    onFailure?: string;
  };
}

export interface TroubleshootingGuide {
  id: string;
  equipmentId?: string;
  equipmentType?: string;
  anomalyType?: string;
  title: string;
  description: string;
  symptoms: string[];
  steps: TroubleshootingStep[];
  estimatedTime: number;
  difficulty: 'easy' | 'medium' | 'hard' | 'expert';
  requiredSkills: string[];
  requiredTools: string[];
  safetyWarnings: string[];
  createdAt: Date;
  updatedAt?: Date;
  createdBy: string;
  version: number;
}

export interface PerformanceMetric {
  id: string;
  equipmentId: string;
  metricType: 'efficiency' | 'availability' | 'mtbf' | 'mttr' | 'oee' | 'energy_consumption';
  value: number;
  unit: string;
  timestamp: Date;
  threshold?: {
    min?: number;
    max?: number;
    target?: number;
  };
  status: 'normal' | 'warning' | 'critical';
}

export interface AlertAcknowledgment {
  alertId: string;
  acknowledgedBy: string;
  acknowledgedAt: Date;
  notes?: string;
}

export interface AlertResolution {
  alertId: string;
  resolvedBy: string;
  resolvedAt: Date;
  resolutionNotes: string;
  actionsTaken: string[];
  preventiveMeasures?: string[];
}

// Equipment Audit Trail Types
export interface EquipmentAuditEntry {
  id: string;
  equipmentId: string;
  action: 'created' | 'updated' | 'deleted' | 'status_changed' | 'maintenance_scheduled' | 'file_added' | 'file_removed';
  timestamp: Date;
  userId: string;
  userName: string;
  userRole?: string;
  changes: EquipmentFieldChange[];
  previousVersion?: Partial<MachineProps>;
  currentVersion?: Partial<MachineProps>;
  reason?: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface EquipmentFieldChange {
  field: string;
  fieldLabel: string;
  oldValue: any;
  newValue: any;
  changeType: 'added' | 'modified' | 'removed';
}

export interface EquipmentVersion {
  id: string;
  equipmentId: string;
  version: number;
  data: MachineProps;
  createdAt: Date;
  createdBy: string;
  changeReason?: string;
  auditEntryId: string;
}

export interface AuditLogFilter {
  equipmentId?: string;
  userId?: string;
  action?: string;
  dateFrom?: Date;
  dateTo?: Date;
  limit?: number;
  offset?: number;
}

export interface ChangeNotification {
  id: string;
  equipmentId: string;
  equipmentName: string;
  auditEntryId: string;
  recipientId: string;
  recipientEmail: string;
  notificationType: 'email' | 'in_app' | 'sms';
  status: 'pending' | 'sent' | 'failed';
  sentAt?: Date;
  failureReason?: string;
}

export interface AuditTrailResponse {
  entries: EquipmentAuditEntry[];
  total: number;
  page: number;
  limit: number;
}

export interface VersionHistoryResponse {
  versions: EquipmentVersion[];
  total: number;
  currentVersion: number;
}
