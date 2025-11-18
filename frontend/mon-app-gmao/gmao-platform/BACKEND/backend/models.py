# models.py - Comprehensive Pydantic models for GMAO Platform
from pydantic import BaseModel, Field, validator
from typing import List, Optional, Dict, Any
from datetime import datetime, date
from enum import Enum
from uuid import UUID, uuid4

# ========================================
# ENUMS - Status and Type Definitions
# ========================================

class TaskStatus(str, Enum):
    COMPLETED = "completed"
    DELAYED = "delayed"
    FOR_CONFIRMATION = "for_confirmation"
    IN_PROGRESS = "in_progress"
    ON_HOLD = "on_hold"
    UPCOMING = "upcoming"
    MISSED = "missed"
    CANCELED = "canceled"

class TaskType(str, Enum):
    URGENT = "urgent"
    ONE_OFF = "one_off"
    PERIODIC = "periodic"
    MAINTENANCE = "maintenance"
    STOPPED_BY_OPERATOR = "stopped_by_operator"

class Priority(str, Enum):
    STANDARD = "standard"
    HIGH = "high"
    URGENT = "urgent"

class EmployeeRole(str, Enum):
    ADMINISTRATOR = "administrator"
    TECHNICIAN = "technician"
    OPERATOR = "operator"
    MANAGER = "manager"

class EquipmentStatus(str, Enum):
    OPERATIONAL = "operational"
    MAINTENANCE = "maintenance"
    BREAKDOWN = "breakdown"
    STOPPED = "stopped"
    DECOMMISSIONED = "decommissioned"

class InventoryType(str, Enum):
    SPARE_PARTS = "spare_parts"
    CONSUMABLES = "consumables"
    TOOLS = "tools"
    MATERIALS = "materials"

class RequestStatus(str, Enum):
    SUBMITTED = "submitted"
    CONFIRMED = "confirmed"
    REJECTED = "rejected"

# ========================================
# BASE MODELS
# ========================================

class BaseEntity(BaseModel):
    """Base model with common fields"""
    id: Optional[str] = Field(default_factory=lambda: str(uuid4()))
    created_at: Optional[datetime] = Field(default_factory=datetime.now)
    updated_at: Optional[datetime] = Field(default_factory=datetime.now)
    created_by: Optional[str] = None
    updated_by: Optional[str] = None

    class Config:
        use_enum_values = True
        json_encoders = {
            datetime: lambda v: v.isoformat()
        }

# ========================================
# LOCATION & GEOGRAPHY MODELS
# ========================================

class Location(BaseModel):
    """Location/Geography model"""
    code: str = Field(..., description="Location code")
    nom: str = Field(..., description="Location name")
    etage: Optional[str] = Field(None, description="Floor/Level")
    batiment: Optional[str] = Field(None, description="Building")
    zone: Optional[str] = Field(None, description="Zone/Area")
    description: Optional[str] = None
    type: Optional[str] = Field(None, description="site|building|floor|zone")
    parent_code: Optional[str] = Field(None, description="Parent location code")
    path: Optional[str] = Field(None, description="Materialized path e.g. /SITE/BLD/F1/Z1")

class LocationCreate(BaseModel):
    code: str
    nom: str
    etage: Optional[str] = None
    batiment: Optional[str] = None
    zone: Optional[str] = None
    description: Optional[str] = None
    type: Optional[str] = None
    parent_code: Optional[str] = None

class LocationUpdate(BaseModel):
    nom: Optional[str] = None
    etage: Optional[str] = None
    batiment: Optional[str] = None
    zone: Optional[str] = None
    description: Optional[str] = None
    type: Optional[str] = None
    parent_code: Optional[str] = None

# ========================================
# EQUIPMENT MODELS
# ========================================

class Equipment(BaseEntity):
    """Equipment/Machine model"""
    guid: str = Field(..., description="Unique equipment identifier")
    nom_equipement: str = Field(..., description="Equipment name")
    code: Optional[str] = Field(None, description="Equipment code")
    type_ifc: Optional[str] = Field(None, description="IFC type classification")
    type_equipement_coswin: Optional[str] = Field(None, description="COSWIN equipment type")
    parent_geo: Location = Field(..., description="Equipment location")
    status: EquipmentStatus = Field(default=EquipmentStatus.OPERATIONAL)
    
    # Technical specifications
    manufacturer: Optional[str] = None
    model: Optional[str] = None
    serial_number: Optional[str] = None
    installation_date: Optional[date] = None
    warranty_expiry: Optional[date] = None
    
    # Maintenance information
    anomalies_possibles: List[str] = Field(default_factory=list)
    maintenance_interval_days: Optional[int] = Field(None, ge=1)
    last_maintenance_date: Optional[date] = None
    next_maintenance_date: Optional[date] = None
    
    # Performance metrics
    downtime_hours: float = Field(default=0.0, ge=0)
    total_maintenance_tasks: int = Field(default=0, ge=0)
    reliability_score: Optional[float] = Field(None, ge=0, le=100)
    
    # Additional metadata
    criticality_level: Priority = Field(default=Priority.STANDARD)
    cost_center: Optional[str] = None
    asset_value: Optional[float] = Field(None, ge=0)
    notes: Optional[str] = None

class EquipmentCreate(BaseModel):
    """Equipment creation model"""
    guid: str
    nom_equipement: str
    code: Optional[str] = None
    type_ifc: Optional[str] = None
    type_equipement_coswin: Optional[str] = None
    parent_geo: Optional[Location] = None
    location_code: Optional[str] = None  # Alternative to parent_geo
    manufacturer: Optional[str] = None
    model: Optional[str] = None
    serial_number: Optional[str] = None
    installation_date: Optional[date] = None
    warranty_expiry: Optional[date] = None
    anomalies_possibles: List[str] = Field(default_factory=list)

class EquipmentUpdate(BaseModel):
    """Equipment update model"""
    nom_equipement: Optional[str] = None
    code: Optional[str] = None
    status: Optional[EquipmentStatus] = None
    parent_geo: Optional[Location] = None
    manufacturer: Optional[str] = None
    model: Optional[str] = None
    anomalies_possibles: Optional[List[str]] = None
    notes: Optional[str] = None

# ========================================
# TASK MODELS
# ========================================

class TaskTimeLog(BaseModel):
    id: Optional[str] = Field(default_factory=lambda: str(uuid4()))
    task_id: str
    performer_id: Optional[str] = None
    started_at: datetime
    stopped_at: Optional[datetime] = None
    duration_min: Optional[int] = None
    note: Optional[str] = None

class TaskPerformer(BaseModel):
    id: Optional[str] = Field(default_factory=lambda: str(uuid4()))
    task_id: str
    employee_id: str
    role_in_task: Optional[str] = None

class TaskAttachment(BaseModel):
    id: Optional[str] = Field(default_factory=lambda: str(uuid4()))
    task_id: str
    url: str
    filename: Optional[str] = None
    content_type: Optional[str] = None
    uploaded_by: Optional[str] = None
    uploaded_at: Optional[datetime] = Field(default_factory=datetime.now)

class TaskMaterialUsed(BaseModel):
    id: Optional[str] = Field(default_factory=lambda: str(uuid4()))
    task_id: str
    inventory_item_id: Optional[str] = None
    material_name: Optional[str] = None
    quantity: float
    unit_cost: Optional[float] = None
    total_cost: Optional[float] = None

class TaskStartRequest(BaseModel):
    performer_id: Optional[str] = None
    note: Optional[str] = None

class TaskStopRequest(BaseModel):
    performer_id: Optional[str] = None
    note: Optional[str] = None

class TaskPerformerCreate(BaseModel):
    employee_id: str
    role_in_task: Optional[str] = None

class TaskMaterialUsedCreate(BaseModel):
    inventory_item_id: Optional[str] = None
    material_name: Optional[str] = None
    quantity: float
    unit_cost: Optional[float] = None
    total_cost: Optional[float] = None

class TaskAttachmentCreate(BaseModel):
    url: str
    filename: Optional[str] = None
    content_type: Optional[str] = None
    uploaded_by: Optional[str] = None

class Task(BaseEntity):
    """Maintenance task model"""
    title: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    status: TaskStatus = Field(default=TaskStatus.UPCOMING)
    priority: Priority = Field(default=Priority.STANDARD)
    type: TaskType = Field(default=TaskType.MAINTENANCE)
    
    # Assignment and scheduling
    assignee_id: Optional[str] = Field(None, description="Assigned employee ID")
    assignee_name: Optional[str] = Field(None, description="Assigned employee name")
    equipment_id: str = Field(..., description="Related equipment ID")
    equipment_name: Optional[str] = Field(None, description="Equipment name")
    location: Optional[str] = Field(None, description="Task location")
    
    # Timing
    scheduled_date: datetime = Field(..., description="Scheduled execution date")
    due_date: Optional[datetime] = Field(None, description="Due date")
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    estimated_duration: int = Field(default=60, ge=1, description="Estimated duration in minutes")
    actual_duration: Optional[int] = Field(None, ge=0, description="Actual duration in minutes")
    
    # Task properties
    is_urgent: bool = Field(default=False)
    is_recurring: bool = Field(default=False)
    recurrence_interval_days: Optional[int] = Field(None, ge=1)
    
    # Work details
    work_instructions: Optional[str] = Field(None, max_length=5000)
    safety_requirements: Optional[List[str]] = Field(default_factory=list)
    required_skills: Optional[List[str]] = Field(default_factory=list)
    required_tools: Optional[List[str]] = Field(default_factory=list)
    
    # Completion details
    completion_notes: Optional[str] = Field(None, max_length=2000)
    materials_used: Optional[List[Dict[str, Any]]] = Field(default_factory=list)
    attachments: Optional[List[str]] = Field(default_factory=list, description="File URLs")
    
    # Metrics
    downtime_caused: Optional[int] = Field(None, ge=0, description="Downtime in minutes")
    cost_labor: Optional[float] = Field(None, ge=0)
    cost_materials: Optional[float] = Field(None, ge=0)
    cost_total: Optional[float] = Field(None, ge=0)

class TaskCreate(BaseModel):
    """Task creation model"""
    title: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    priority: Priority = Field(default=Priority.STANDARD)
    type: TaskType = Field(default=TaskType.MAINTENANCE)
    assignee_id: Optional[str] = None
    equipment_id: str
    location: Optional[str] = None
    scheduled_date: datetime
    estimated_duration: int = Field(default=60, ge=1)
    is_urgent: bool = Field(default=False)
    work_instructions: Optional[str] = None
    safety_requirements: Optional[List[str]] = Field(default_factory=list)

class TaskUpdate(BaseModel):
    """Task update model"""
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[TaskStatus] = None
    priority: Optional[Priority] = None
    assignee_id: Optional[str] = None
    scheduled_date: Optional[datetime] = None
    completion_notes: Optional[str] = None
    materials_used: Optional[List[Dict[str, Any]]] = None

# ========================================
# EMPLOYEE MODELS
# ========================================

class Employee(BaseEntity):
    """Employee model"""
    name: str = Field(..., min_length=1, max_length=100)
    username: str = Field(..., min_length=3, max_length=50)
    email: Optional[str] = Field(None, pattern=r'^[\w\.-]+@[\w\.-]+\.\w+$')
    phone: Optional[str] = None
    role: EmployeeRole = Field(default=EmployeeRole.TECHNICIAN)
    position: Optional[str] = None
    department: Optional[str] = None
    
    # Skills and certifications
    skills: Optional[List[str]] = Field(default_factory=list)
    certifications: Optional[List[str]] = Field(default_factory=list)
    specializations: Optional[List[str]] = Field(default_factory=list)
    
    # Employment details
    hire_date: Optional[date] = None
    supervisor_id: Optional[str] = None
    cost_per_hour: Optional[float] = Field(None, ge=0)
    
    # Task metrics
    active_tasks: int = Field(default=0, ge=0)
    completed_tasks: int = Field(default=0, ge=0)
    average_completion_time: Optional[float] = Field(None, ge=0)
    efficiency_rating: Optional[float] = Field(None, ge=0, le=100)
    
    # Availability
    is_active: bool = Field(default=True)
    availability_status: Optional[str] = Field(default="available")
    current_location: Optional[str] = None

class EmployeeCreate(BaseModel):
    """Employee creation model"""
    name: str = Field(..., min_length=1, max_length=100)
    username: str = Field(..., min_length=3, max_length=50)
    email: Optional[str] = None
    role: EmployeeRole = Field(default=EmployeeRole.TECHNICIAN)
    position: Optional[str] = None
    skills: Optional[List[str]] = Field(default_factory=list)

class EmployeeUpdate(BaseModel):
    """Employee update model"""
    name: Optional[str] = None
    email: Optional[str] = None
    role: Optional[EmployeeRole] = None
    position: Optional[str] = None
    skills: Optional[List[str]] = None
    is_active: Optional[bool] = None

# ========================================
# INVENTORY MODELS
# ========================================

class InventoryItem(BaseEntity):
    """Inventory item model"""
    title: str = Field(..., min_length=1, max_length=200)
    code: str = Field(..., min_length=1, max_length=50)
    description: Optional[str] = Field(None, max_length=1000)
    type: InventoryType = Field(default=InventoryType.SPARE_PARTS)
    
    # Stock information
    available_quantity: float = Field(default=0.0, ge=0)
    minimum_quantity: float = Field(default=0.0, ge=0)
    maximum_quantity: Optional[float] = Field(None, ge=0)
    reorder_point: Optional[float] = Field(None, ge=0)
    
    # Location and organization
    warehouse: str = Field(..., description="Warehouse location")
    area: Optional[str] = Field(None, description="Specific area in warehouse")
    shelf: Optional[str] = Field(None, description="Shelf location")
    
    # Unit and pricing
    unit: str = Field(default="piece", description="Unit of measurement")
    unit_cost: Optional[float] = Field(None, ge=0)
    total_value: Optional[float] = Field(None, ge=0)
    
    # Supplier information
    supplier: Optional[str] = None
    supplier_part_number: Optional[str] = None
    lead_time_days: Optional[int] = Field(None, ge=0)
    
    # Usage tracking
    total_consumed: float = Field(default=0.0, ge=0)
    last_usage_date: Optional[date] = None
    average_monthly_consumption: Optional[float] = Field(None, ge=0)
    
    # Compatibility
    compatible_equipment: Optional[List[str]] = Field(default_factory=list)
    
    # Status
    is_active: bool = Field(default=True)
    is_critical: bool = Field(default=False, description="Critical spare part")
    notes: Optional[str] = None

class InventoryItemCreate(BaseModel):
    """Inventory item creation model"""
    title: str = Field(..., min_length=1, max_length=200)
    code: str = Field(..., min_length=1, max_length=50)
    description: Optional[str] = None
    type: InventoryType = Field(default=InventoryType.SPARE_PARTS)
    available_quantity: float = Field(default=0.0, ge=0)
    minimum_quantity: float = Field(default=0.0, ge=0)
    warehouse: str
    unit: str = Field(default="piece")

class InventoryItemUpdate(BaseModel):
    """Inventory item update model"""
    title: Optional[str] = None
    description: Optional[str] = None
    available_quantity: Optional[float] = None
    minimum_quantity: Optional[float] = None
    warehouse: Optional[str] = None
    unit_cost: Optional[float] = None
    supplier: Optional[str] = None
    is_active: Optional[bool] = None

# ========================================
# ANALYTICS MODELS
# ========================================

class KPIMetrics(BaseModel):
    """KPI metrics model"""
    total_downtime_hours: float = Field(default=0.0, ge=0)
    emergency_downtime_hours: float = Field(default=0.0, ge=0)
    preventive_downtime_hours: float = Field(default=0.0, ge=0)
    mttr_hours: float = Field(default=0.0, ge=0, description="Mean Time To Repair")
    mtbf_hours: Optional[float] = Field(None, ge=0, description="Mean Time Between Failures")
    
    # Task metrics
    total_tasks: int = Field(default=0, ge=0)
    completed_tasks: int = Field(default=0, ge=0)
    overdue_tasks: int = Field(default=0, ge=0)
    completion_rate: float = Field(default=0.0, ge=0, le=100)
    
    # Cost metrics
    total_maintenance_cost: float = Field(default=0.0, ge=0)
    labor_cost: float = Field(default=0.0, ge=0)
    materials_cost: float = Field(default=0.0, ge=0)
    
    # Equipment metrics
    total_equipment: int = Field(default=0, ge=0)
    operational_equipment: int = Field(default=0, ge=0)
    equipment_availability: float = Field(default=0.0, ge=0, le=100)
    
    # Date range
    period_start: date
    period_end: date
    calculated_at: datetime = Field(default_factory=datetime.now)

class TaskStatusSummary(BaseModel):
    """Task status summary"""
    status: TaskStatus
    count: int = Field(ge=0)
    percentage: float = Field(ge=0, le=100)

class EquipmentDowntimeReport(BaseModel):
    """Equipment downtime report"""
    equipment_id: str
    equipment_name: str
    total_downtime_hours: float = Field(ge=0)
    number_of_incidents: int = Field(ge=0)
    average_repair_time: float = Field(ge=0)
    downtime_cost: Optional[float] = Field(None, ge=0)

# ========================================
# RESPONSE MODELS
# ========================================

class PaginatedResponse(BaseModel):
    """Generic paginated response"""
    items: List[Any]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    limit: int = Field(ge=1)
    pages: int = Field(ge=1)

class APIResponse(BaseModel):
    """Generic API response"""
    success: bool = True
    message: Optional[str] = None
    data: Optional[Any] = None
    errors: Optional[List[str]] = Field(default_factory=list)

# ========================================
# DEMANDE INTERVENTION MODELS (Legacy Support)
# ========================================

class DemandeIntervention(BaseModel):
    """Legacy DI model for backward compatibility"""
    guid: str
    nom_equipement: str
    anomalie_selectionnee: str
    description_supplementaire: str
    date_creation: str
    media_urls: List[str] = Field(default_factory=list)

class DemandeInterventionResponse(DemandeIntervention):
    """Legacy DI response model"""
    id: str
    status: str = "submitted"
    priority: Optional[str] = "normale"
    assigned_to: Optional[str] = None
    created_task_id: Optional[str] = None

class ConfirmInterventionRequest(BaseModel):
    """Request body to confirm an intervention request and create a work card"""
    technician_id: str
    priority: Optional[Priority] = Priority.STANDARD
    is_urgent: Optional[bool] = False
    estimated_duration: Optional[int] = 60
    work_instructions: Optional[str] = None
    scheduled_date: Optional[datetime] = None

# ========================================
# FUNCTIONAL INTERVENTION REQUEST (New)
# ========================================

class InterventionRequestCreate(BaseModel):
    equipment_reference: Optional[str] = None
    equipment_name: str
    symptoms: str
    description: Optional[str] = None
    submitted_at: Optional[datetime] = Field(default_factory=datetime.now)
    sender_name: Optional[str] = None
    sender_contact: Optional[str] = None
    sender_department: Optional[str] = None

class InterventionRequest(BaseModel):
    id: str
    equipment_reference: Optional[str] = None
    equipment_name: str
    symptoms: str
    description: Optional[str] = None
    submitted_at: datetime
    sender_user_id: Optional[str] = None
    sender_name: Optional[str] = None
    sender_contact: Optional[str] = None
    sender_department: Optional[str] = None
    # Derived
    equipment_id: Optional[str] = None
    location_code: Optional[str] = None
    status: RequestStatus = RequestStatus.SUBMITTED
    created_task_id: Optional[str] = None
    confirmed_by: Optional[str] = None
    confirmed_at: Optional[datetime] = None

    class Config:
        from_attributes = True

# ========================================
# AUTHENTICATION MODELS
# ========================================

class UserBase(BaseModel):
    """Base user model"""
    username: str = Field(..., min_length=3, max_length=50)
    email: Optional[str] = Field(None, pattern=r'^[\w\.-]+@[\w\.-]+\.\w+$')
    full_name: str = Field(..., min_length=1, max_length=100)
    role: EmployeeRole = Field(default=EmployeeRole.TECHNICIAN)
    department: Optional[str] = None
    position: Optional[str] = None
    phone: Optional[str] = None

class UserCreate(UserBase):
    """User creation model"""
    password: str = Field(..., min_length=8, max_length=100)

class UserUpdate(BaseModel):
    """User update model"""
    email: Optional[str] = Field(None, pattern=r'^[\w\.-]+@[\w\.-]+\.\w+$')
    full_name: Optional[str] = Field(None, min_length=1, max_length=100)
    role: Optional[EmployeeRole] = None
    department: Optional[str] = None
    position: Optional[str] = None
    phone: Optional[str] = None
    is_active: Optional[bool] = None

class UserResponse(UserBase):
    """User response model"""
    id: str
    is_active: bool
    is_verified: bool
    avatar_url: Optional[str] = None
    last_login: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class UserProfile(UserResponse):
    """Extended user profile model"""
    preferences: Dict[str, Any] = Field(default_factory=dict)

class LoginRequest(BaseModel):
    """Login request model"""
    username: str = Field(..., min_length=3, max_length=50)
    password: str = Field(..., min_length=1, max_length=100)

class LoginResponse(BaseModel):
    """Login response model"""
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int  # seconds
    user: UserResponse

class TokenRefreshRequest(BaseModel):
    """Token refresh request model"""
    refresh_token: str

class TokenRefreshResponse(BaseModel):
    """Token refresh response model"""
    access_token: str
    token_type: str = "bearer"
    expires_in: int  # seconds

class ChangePasswordRequest(BaseModel):
    """Change password request model"""
    current_password: str = Field(..., min_length=1, max_length=100)
    new_password: str = Field(..., min_length=8, max_length=100)

class ResetPasswordRequest(BaseModel):
    """Reset password request model"""
    email: str = Field(..., pattern=r'^[\w\.-]+@[\w\.-]+\.\w+$')

class ResetPasswordConfirm(BaseModel):
    """Reset password confirmation model"""
    token: str
    new_password: str = Field(..., min_length=8, max_length=100)
