# database.py - Database configuration and SQLAlchemy setup
from sqlalchemy import create_engine, Column, String, DateTime, Float, Integer, Boolean, Text, ForeignKey, JSON, Date, Enum as SQLEnum
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session, relationship
from sqlalchemy.dialects.sqlite import JSON as SQLiteJSON
from datetime import datetime, date
from typing import Generator
from uuid import uuid4
import os
from models import TaskStatus, TaskType, Priority, EmployeeRole, EquipmentStatus, InventoryType, RequestStatus

# Database configuration
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./gmao_platform.db")

# Create engine
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False} if "sqlite" in DATABASE_URL else {},
    echo=False  # Set to True for SQL debugging
)

# Create session factory
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Create base class for models
Base = declarative_base()

# Base model with common fields
class BaseDBModel(Base):
    __abstract__ = True
    
    id = Column(String, primary_key=True, default=lambda: str(uuid4()))
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    created_by = Column(String, nullable=True)
    updated_by = Column(String, nullable=True)

# Location model
class LocationDB(Base):
    __tablename__ = "locations"
    
    code = Column(String, primary_key=True, index=True)
    nom = Column(String, nullable=False)
    etage = Column(String, nullable=True)
    batiment = Column(String, nullable=True)
    zone = Column(String, nullable=True)
    description = Column(Text, nullable=True)
    type = Column(String, nullable=True)  # site|building|floor|zone
    parent_code = Column(String, ForeignKey("locations.code"), nullable=True)
    path = Column(String, nullable=True)  # Materialized path
    
    # Self-referential relationship
    parent = relationship("LocationDB", remote_side=lambda: [LocationDB.code], backref="children")
    
    # Equipment relationship
    equipment = relationship("EquipmentDB", back_populates="location")

class EquipmentDB(BaseDBModel):
    """Equipment database model"""
    __tablename__ = "equipment"
    
    guid = Column(String, unique=True, index=True, nullable=False)
    nom_equipement = Column(String, nullable=False)
    code = Column(String, nullable=True)
    type_ifc = Column(String, nullable=True)
    type_equipement_coswin = Column(String, nullable=True)
    
    # Location (foreign key)
    location_code = Column(String, ForeignKey("locations.code"))
    location = relationship("LocationDB", back_populates="equipment")
    
    status = Column(SQLEnum(EquipmentStatus), default=EquipmentStatus.OPERATIONAL)
    
    # Technical specifications
    manufacturer = Column(String, nullable=True)
    model = Column(String, nullable=True)
    serial_number = Column(String, nullable=True)
    installation_date = Column(Date, nullable=True)
    warranty_expiry = Column(Date, nullable=True)
    
    # Maintenance information
    anomalies_possibles = Column(SQLiteJSON, default=list)
    maintenance_interval_days = Column(Integer, nullable=True)
    last_maintenance_date = Column(Date, nullable=True)
    next_maintenance_date = Column(Date, nullable=True)
    
    # Performance metrics
    downtime_hours = Column(Float, default=0.0)
    total_maintenance_tasks = Column(Integer, default=0)
    reliability_score = Column(Float, nullable=True)
    
    # Additional metadata
    criticality_level = Column(SQLEnum(Priority), default=Priority.STANDARD)
    cost_center = Column(String, nullable=True)
    asset_value = Column(Float, nullable=True)
    notes = Column(Text, nullable=True)
    
    # Relationships
    tasks = relationship("TaskDB", back_populates="equipment")

class EmployeeDB(BaseDBModel):
    """Employee database model"""
    __tablename__ = "employees"
    
    name = Column(String, nullable=False)
    username = Column(String, unique=True, index=True, nullable=False)
    email = Column(String, unique=True, index=True, nullable=True)
    phone = Column(String, nullable=True)
    role = Column(SQLEnum(EmployeeRole), nullable=True)
    position = Column(String, nullable=True)
    department = Column(String, nullable=True)
    
    # Skills and certifications
    skills = Column(SQLiteJSON, default=list)
    certifications = Column(SQLiteJSON, default=list)
    specializations = Column(SQLiteJSON, default=list)
    
    # Employment details
    hire_date = Column(Date, nullable=True)
    supervisor_id = Column(String, ForeignKey("employees.id"), nullable=True)
    
    # Performance metrics
    cost_per_hour = Column(Float, nullable=True)
    active_tasks = Column(Integer, default=0)
    completed_tasks = Column(Integer, default=0)
    average_completion_time = Column(Float, nullable=True)
    efficiency_rating = Column(Float, nullable=True)
    
    # Status
    is_active = Column(Boolean, default=True)
    availability_status = Column(String, default="available")
    current_location = Column(String, nullable=True)
    
    # Relationships
    supervisor = relationship("EmployeeDB", remote_side=lambda: [EmployeeDB.id])
    assigned_tasks = relationship("TaskDB", back_populates="assignee")
    time_logs = relationship("TaskTimeLogDB", back_populates="performer")

class TaskDB(BaseDBModel):
    """Task database model"""
    __tablename__ = "tasks"
    
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    status = Column(SQLEnum(TaskStatus), default=TaskStatus.UPCOMING)
    priority = Column(SQLEnum(Priority), default=Priority.STANDARD)
    type = Column(SQLEnum(TaskType), default=TaskType.MAINTENANCE)
    
    # Assignment
    assignee_id = Column(String, ForeignKey("employees.id"), nullable=True)
    assignee_name = Column(String, nullable=True)  # Denormalized for performance
    
    # Equipment
    equipment_id = Column(String, ForeignKey("equipment.id"), nullable=False)
    equipment_name = Column(String, nullable=True)  # Denormalized for performance
    location = Column(String, nullable=True)
    
    # Scheduling
    scheduled_date = Column(DateTime, nullable=False)
    due_date = Column(DateTime, nullable=True)
    started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    
    # Duration
    estimated_duration = Column(Integer, nullable=True)  # in minutes
    actual_duration = Column(Integer, nullable=True)  # in minutes
    
    # Task properties
    is_urgent = Column(Boolean, default=False)
    is_recurring = Column(Boolean, default=False)
    recurrence_interval_days = Column(Integer, nullable=True)
    
    # Work details
    work_instructions = Column(Text, nullable=True)
    safety_requirements = Column(SQLiteJSON, default=list)
    required_skills = Column(SQLiteJSON, default=list)
    required_tools = Column(SQLiteJSON, default=list)
    completion_notes = Column(Text, nullable=True)
    
    # Materials and attachments
    materials_used = Column(SQLiteJSON, default=list)
    attachments = Column(SQLiteJSON, default=list)
    
    # Metrics
    downtime_caused = Column(Integer, default=0)  # in minutes
    cost_labor = Column(Float, nullable=True)
    cost_materials = Column(Float, nullable=True)
    cost_total = Column(Float, nullable=True)
    
    # Relationships
    assignee = relationship("EmployeeDB", back_populates="assigned_tasks")
    equipment = relationship("EquipmentDB", back_populates="tasks")
    time_logs = relationship("TaskTimeLogDB", back_populates="task")
    performers = relationship("TaskPerformerDB", back_populates="task")
    attachments_rel = relationship("TaskAttachmentDB", back_populates="task")
    materials_used_rel = relationship("TaskMaterialUsedDB", back_populates="task")

class TaskTimeLogDB(BaseDBModel):
    """Task time log database model"""
    __tablename__ = "task_time_logs"
    
    task_id = Column(String, ForeignKey("tasks.id"), nullable=False)
    performer_id = Column(String, ForeignKey("employees.id"), nullable=True)
    started_at = Column(DateTime, nullable=False)
    stopped_at = Column(DateTime, nullable=True)
    duration_min = Column(Integer, nullable=True)
    note = Column(Text, nullable=True)
    
    # Relationships
    task = relationship("TaskDB", back_populates="time_logs")
    performer = relationship("EmployeeDB", back_populates="time_logs")

class TaskPerformerDB(BaseDBModel):
    """Task performer database model"""
    __tablename__ = "task_performers"
    
    task_id = Column(String, ForeignKey("tasks.id"), nullable=False)
    employee_id = Column(String, ForeignKey("employees.id"), nullable=False)
    role_in_task = Column(String, nullable=True)
    
    # Relationships
    task = relationship("TaskDB", back_populates="performers")
    employee = relationship("EmployeeDB")

class TaskAttachmentDB(BaseDBModel):
    """Task attachment database model"""
    __tablename__ = "task_attachments"
    
    task_id = Column(String, ForeignKey("tasks.id"), nullable=False)
    url = Column(Text, nullable=False)
    filename = Column(String, nullable=True)
    content_type = Column(String, nullable=True)
    uploaded_by = Column(String, ForeignKey("users.id"), nullable=True)
    uploaded_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    task = relationship("TaskDB", back_populates="attachments_rel")
    uploader = relationship("UserDB")

class TaskMaterialUsedDB(BaseDBModel):
    """Task material used database model"""
    __tablename__ = "task_materials_used"
    
    task_id = Column(String, ForeignKey("tasks.id"), nullable=False)
    inventory_item_id = Column(String, ForeignKey("inventory_items.id"), nullable=True)
    material_name = Column(String, nullable=True)
    quantity = Column(Float, nullable=False)
    unit_cost = Column(Float, nullable=True)
    total_cost = Column(Float, nullable=True)
    
    # Relationships
    task = relationship("TaskDB", back_populates="materials_used_rel")
    inventory_item = relationship("InventoryItemDB")

class InventoryItemDB(BaseDBModel):
    """Inventory item database model"""
    __tablename__ = "inventory_items"
    
    title = Column(String, nullable=False)
    code = Column(String, unique=True, index=True, nullable=False)
    description = Column(Text, nullable=True)
    type = Column(SQLEnum(InventoryType), nullable=True)
    
    # Quantities
    available_quantity = Column(Float, default=0.0)
    minimum_quantity = Column(Float, default=0.0)
    maximum_quantity = Column(Float, nullable=True)
    reorder_point = Column(Float, nullable=True)
    
    # Location
    warehouse = Column(String, nullable=False)
    area = Column(String, nullable=True)
    shelf = Column(String, nullable=True)
    
    # Pricing
    unit = Column(String, nullable=True)
    unit_cost = Column(Float, nullable=True)
    total_value = Column(Float, nullable=True)
    
    # Supplier information
    supplier = Column(String, nullable=True)
    supplier_part_number = Column(String, nullable=True)
    lead_time_days = Column(Integer, nullable=True)
    
    # Usage statistics
    total_consumed = Column(Float, default=0.0)
    last_usage_date = Column(Date, nullable=True)
    average_monthly_consumption = Column(Float, nullable=True)
    
    # Metadata
    compatible_equipment = Column(SQLiteJSON, default=list)
    is_active = Column(Boolean, default=True)
    is_critical = Column(Boolean, default=False)
    notes = Column(Text, nullable=True)

class DemandeInterventionDB(BaseDBModel):
    """Legacy intervention request model"""
    __tablename__ = "demandes_intervention"
    
    guid = Column(String, nullable=False)
    nom_equipement = Column(String, nullable=False)
    anomalie_selectionnee = Column(String, nullable=False)
    description_supplementaire = Column(Text, nullable=True)
    date_creation = Column(String, nullable=False)
    media_urls = Column(SQLiteJSON, default=list)
    status = Column(String, default="submitted")
    priority = Column(String, nullable=True)
    assigned_to = Column(String, nullable=True)
    created_task_id = Column(String, nullable=True)

class InterventionRequestDB(BaseDBModel):
    """Modern intervention request model"""
    __tablename__ = "intervention_requests"
    
    # Equipment identification
    equipment_reference = Column(String, nullable=True)
    equipment_name = Column(String, nullable=False)
    
    # Request details
    symptoms = Column(Text, nullable=False)
    description = Column(Text, nullable=True)
    submitted_at = Column(DateTime, default=datetime.utcnow)
    
    # Requester information
    sender_user_id = Column(String, ForeignKey("users.id"), nullable=True)
    sender_name = Column(String, nullable=True)
    sender_contact = Column(String, nullable=True)
    sender_department = Column(String, nullable=True)
    
    # Equipment and location
    equipment_id = Column(String, ForeignKey("equipment.id"), nullable=True)
    location_code = Column(String, ForeignKey("locations.code"), nullable=True)
    
    # Status and workflow
    status = Column(SQLEnum(RequestStatus), default=RequestStatus.SUBMITTED)
    created_task_id = Column(String, ForeignKey("tasks.id"), nullable=True)
    confirmed_by = Column(String, ForeignKey("users.id"), nullable=True)
    confirmed_at = Column(DateTime, nullable=True)
    
    # Relationships
    sender = relationship("UserDB", foreign_keys=[sender_user_id])
    equipment = relationship("EquipmentDB")
    location = relationship("LocationDB")
    created_task = relationship("TaskDB")
    confirmer = relationship("UserDB", foreign_keys=[confirmed_by])

class UserDB(BaseDBModel):
    """User authentication and profile model"""
    __tablename__ = "users"
    
    username = Column(String, unique=True, index=True, nullable=False)
    email = Column(String, unique=True, index=True, nullable=True)
    full_name = Column(String, nullable=False)
    hashed_password = Column(String, nullable=False)
    
    # Role and permissions
    role = Column(SQLEnum(EmployeeRole), default=EmployeeRole.TECHNICIAN)
    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=False)
    
    # Profile information
    employee_id = Column(String, ForeignKey("employees.id"), nullable=True)
    avatar_url = Column(String, nullable=True)
    department = Column(String, nullable=True)
    position = Column(String, nullable=True)
    phone = Column(String, nullable=True)
    
    # Authentication metadata
    last_login = Column(DateTime, nullable=True)
    password_changed_at = Column(DateTime, default=datetime.utcnow)
    preferences = Column(SQLiteJSON, default=dict)
    
    # Relationships
    employee = relationship("EmployeeDB")

# Database dependency
def get_db() -> Generator[Session, None, None]:
    """Get database session"""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def init_database():
    """Initialize database with tables and sample data"""
    # Create all tables
    Base.metadata.create_all(bind=engine)
    
    # Add sample data if database is empty
    db = SessionLocal()
    try:
        # Check if we have any locations
        location_count = db.query(LocationDB).count()
        if location_count == 0:
            print("🏗️  Creating sample locations...")
            create_sample_locations(db)
        
        # Check if we have any employees
        employee_count = db.query(EmployeeDB).count()
        if employee_count == 0:
            print("👥 Creating sample employees...")
            create_sample_employees(db)
        
        # Check if we have any users
        user_count = db.query(UserDB).count()
        if user_count == 0:
            print("🔐 Creating default users...")
            create_default_users(db)
        
        # Check if we have any equipment
        equipment_count = db.query(EquipmentDB).count()
        if equipment_count == 0:
            print("🏭 Loading equipment from mock data...")
            load_equipment_from_mock_data(db)
        
        db.commit()
        print("✅ Database initialized with sample data")
        
        # Print default user credentials
        print("🔐 Default users created:")
        print("   👤 admin / admin123 (Administrator)")
        print("   👤 ibrahimelmao101 / ibrahim123 (Administrator)")
        
    except Exception as e:
        print(f"❌ Error initializing database: {e}")
        db.rollback()
    finally:
        db.close()

def get_database_stats():
    """Get database statistics"""
    db = SessionLocal()
    try:
        stats = {
            'equipment_count': db.query(EquipmentDB).count(),
            'tasks_count': db.query(TaskDB).count(),
            'employees_count': db.query(EmployeeDB).count(),
            'inventory_count': db.query(InventoryItemDB).count(),
            'locations_count': db.query(LocationDB).count(),
            'users_count': db.query(UserDB).count(),
        }
        return stats
    finally:
        db.close()

def create_sample_locations(db: Session):
    """Create sample location hierarchy"""
    locations = [
        # Main site
        {"code": "SITE1", "nom": "Main Site", "type": "site", "parent_code": None, "path": "/SITE1"},
        
        # Buildings
        {"code": "BLD-A", "nom": "Building Alpha", "type": "building", "parent_code": "SITE1", "path": "/SITE1/BLD-A"},
        {"code": "BLD-B", "nom": "Building Beta", "type": "building", "parent_code": "SITE1", "path": "/SITE1/BLD-B"},
        
        # Floors in Building A
        {"code": "BLD-A-F1", "nom": "Floor 1", "type": "floor", "parent_code": "BLD-A", "path": "/SITE1/BLD-A/BLD-A-F1"},
        {"code": "BLD-A-F2", "nom": "Floor 2", "type": "floor", "parent_code": "BLD-A", "path": "/SITE1/BLD-A/BLD-A-F2"},
        {"code": "BLD-A-F3", "nom": "Floor 3", "type": "floor", "parent_code": "BLD-A", "path": "/SITE1/BLD-A/BLD-A-F3"},
        {"code": "BLD-A-F4", "nom": "Floor 4", "type": "floor", "parent_code": "BLD-A", "path": "/SITE1/BLD-A/BLD-A-F4"},
        {"code": "BLD-A-F5", "nom": "Floor 5", "type": "floor", "parent_code": "BLD-A", "path": "/SITE1/BLD-A/BLD-A-F5"},
    ]
    
    # Add wings for each floor
    for floor in range(1, 6):
        floor_code = f"BLD-A-F{floor}"
        locations.extend([
            {"code": f"{floor_code}-L", "nom": "Left Wing", "type": "wing", "parent_code": floor_code, "path": f"/SITE1/BLD-A/{floor_code}/{floor_code}-L"},
            {"code": f"{floor_code}-R", "nom": "Right Wing", "type": "wing", "parent_code": floor_code, "path": f"/SITE1/BLD-A/{floor_code}/{floor_code}-R"},
        ])
        
        # Add rooms for each wing
        for wing in ["L", "R"]:
            wing_code = f"{floor_code}-{wing}"
            locations.extend([
                {"code": f"{wing_code}-CVCD", "nom": "CVCD_Local", "type": "room", "parent_code": wing_code, "path": f"/SITE1/BLD-A/{floor_code}/{wing_code}/{wing_code}-CVCD"},
                {"code": f"{wing_code}-ELEC", "nom": "ELEC_Local", "type": "room", "parent_code": wing_code, "path": f"/SITE1/BLD-A/{floor_code}/{wing_code}/{wing_code}-ELEC"},
                {"code": f"{wing_code}-TECH", "nom": "TECH_Local", "type": "room", "parent_code": wing_code, "path": f"/SITE1/BLD-A/{floor_code}/{wing_code}/{wing_code}-TECH"},
                {"code": f"{wing_code}-OFF-{floor}01", "nom": f"Office {floor}01", "type": "office", "parent_code": wing_code, "path": f"/SITE1/BLD-A/{floor_code}/{wing_code}/{wing_code}-OFF-{floor}01"},
                {"code": f"{wing_code}-OFF-{floor}02", "nom": f"Office {floor}02", "type": "office", "parent_code": wing_code, "path": f"/SITE1/BLD-A/{floor_code}/{wing_code}/{wing_code}-OFF-{floor}02"},
            ])
    
    # Similar structure for Building B
    for floor in range(1, 6):
        floor_code = f"BLD-B-F{floor}"
        locations.extend([
            {"code": floor_code, "nom": f"Floor {floor}", "type": "floor", "parent_code": "BLD-B", "path": f"/SITE1/BLD-B/{floor_code}"},
            {"code": f"{floor_code}-L", "nom": "Left Wing", "type": "wing", "parent_code": floor_code, "path": f"/SITE1/BLD-B/{floor_code}/{floor_code}-L"},
            {"code": f"{floor_code}-R", "nom": "Right Wing", "type": "wing", "parent_code": floor_code, "path": f"/SITE1/BLD-B/{floor_code}/{floor_code}-R"},
        ])
        
        for wing in ["L", "R"]:
            wing_code = f"{floor_code}-{wing}"
            locations.extend([
                {"code": f"{wing_code}-CVCD", "nom": "CVCD_Local", "type": "room", "parent_code": wing_code, "path": f"/SITE1/BLD-B/{floor_code}/{wing_code}/{wing_code}-CVCD"},
                {"code": f"{wing_code}-ELEC", "nom": "ELEC_Local", "type": "room", "parent_code": wing_code, "path": f"/SITE1/BLD-B/{floor_code}/{wing_code}/{wing_code}-ELEC"},
                {"code": f"{wing_code}-TECH", "nom": "TECH_Local", "type": "room", "parent_code": wing_code, "path": f"/SITE1/BLD-B/{floor_code}/{wing_code}/{wing_code}-TECH"},
                {"code": f"{wing_code}-OFF-{floor}01", "nom": f"Office {floor}01", "type": "office", "parent_code": wing_code, "path": f"/SITE1/BLD-B/{floor_code}/{wing_code}/{wing_code}-OFF-{floor}01"},
                {"code": f"{wing_code}-OFF-{floor}02", "nom": f"Office {floor}02", "type": "office", "parent_code": wing_code, "path": f"/SITE1/BLD-B/{floor_code}/{wing_code}/{wing_code}-OFF-{floor}02"},
            ])
    
    for loc_data in locations:
        location = LocationDB(**loc_data)
        db.add(location)

def create_sample_employees(db: Session):
    """Create sample employees"""
    employees = [
        {
            "id": "emp-001",
            "name": "Ibrahim Elmahantari",
            "username": "ibrahimelmao101",
            "email": "ibrahim@gmao.com",
            "role": EmployeeRole.ADMINISTRATOR,
            "position": "Administrateur Système",
            "department": "Administration",
            "completed_tasks": 150,
            "efficiency_rating": 92.0,
            "specializations": []
        },
        {
            "id": "emp-002",
            "name": "Amine Haddad",
            "username": "amine.haddad",
            "email": "amine.haddad@gmao.com",
            "role": EmployeeRole.TECHNICIAN,
            "position": "Technicien CVCD",
            "department": "CVCD",
            "completed_tasks": 89,
            "efficiency_rating": 88.0,
            "specializations": ["CVCD", "HVAC"]
        },
        {
            "id": "emp-003",
            "name": "Karim Saidi",
            "username": "karim.saidi",
            "email": "karim.saidi@gmao.com",
            "role": EmployeeRole.TECHNICIAN,
            "position": "Technicien HVAC",
            "department": "CVCD",
            "completed_tasks": 76,
            "efficiency_rating": 85.0,
            "specializations": ["CVCD", "HVAC"]
        },
        {
            "id": "emp-004",
            "name": "Rachid El Ghazi",
            "username": "rachid.elghazi",
            "email": "rachid.elghazi@gmao.com",
            "role": EmployeeRole.TECHNICIAN,
            "position": "Technicien CVCD Senior",
            "department": "CVCD",
            "completed_tasks": 112,
            "efficiency_rating": 91.0,
            "specializations": ["CVCD", "HVAC"]
        },
        {
            "id": "emp-005",
            "name": "Meryem El Fassi",
            "username": "meryem.elfassi",
            "email": "meryem.elfassi@gmao.com",
            "role": EmployeeRole.TECHNICIAN,
            "position": "Technicien HVAC",
            "department": "CVCD",
            "completed_tasks": 67,
            "efficiency_rating": 83.0,
            "specializations": ["CVCD", "HVAC"]
        },
        {
            "id": "emp-006",
            "name": "Adil Hafidi",
            "username": "adil.hafidi",
            "email": "adil.hafidi@gmao.com",
            "role": EmployeeRole.TECHNICIAN,
            "position": "Technicien CVCD",
            "department": "CVCD",
            "completed_tasks": 54,
            "efficiency_rating": 80.0,
            "specializations": ["CVCD", "HVAC"]
        },
        {
            "id": "emp-007",
            "name": "Sofia Benali",
            "username": "sofia.benali",
            "email": "sofia.benali@gmao.com",
            "role": EmployeeRole.TECHNICIAN,
            "position": "Électricien",
            "department": "Electrical",
            "completed_tasks": 95,
            "efficiency_rating": 89.0,
            "specializations": ["Electrical", "Électricien"]
        },
        {
            "id": "emp-008",
            "name": "Youssef Ait Lahcen",
            "username": "youssef.aitlahcen",
            "email": "youssef.aitlahcen@gmao.com",
            "role": EmployeeRole.TECHNICIAN,
            "position": "Électricien Industriel",
            "department": "Electrical",
            "completed_tasks": 78,
            "efficiency_rating": 86.0,
            "specializations": ["Electrical", "Électricien"]
        },
        {
            "id": "emp-009",
            "name": "Nadia Laaroussi",
            "username": "nadia.laaroussi",
            "email": "nadia.laaroussi@gmao.com",
            "role": EmployeeRole.TECHNICIAN,
            "position": "Électricien",
            "department": "Electrical",
            "completed_tasks": 63,
            "efficiency_rating": 84.0,
            "specializations": ["Electrical", "Électricien"]
        },
        {
            "id": "emp-010",
            "name": "Hassan Benjelloun",
            "username": "hassan.benjelloun",
            "email": "hassan.benjelloun@gmao.com",
            "role": EmployeeRole.TECHNICIAN,
            "position": "Technicien Production",
            "department": "Production",
            "completed_tasks": 89,
            "efficiency_rating": 87.0,
            "specializations": ["Production", "General"]
        },
        {
            "id": "emp-011",
            "name": "Fatima Zahra Alami",
            "username": "fatima.alami",
            "email": "fatima.alami@gmao.com",
            "role": EmployeeRole.TECHNICIAN,
            "position": "Technicien Production",
            "department": "Production",
            "completed_tasks": 56,
            "efficiency_rating": 82.0,
            "specializations": ["Production", "General"]
        },
        {
            "id": "emp-012",
            "name": "Zineb Tazi",
            "username": "zineb.tazi",
            "email": "zineb.tazi@gmao.com",
            "role": EmployeeRole.TECHNICIAN,
            "position": "Technicien Production",
            "department": "Production",
            "completed_tasks": 42,
            "efficiency_rating": 78.0,
            "specializations": ["Production", "General"]
        },
        {
            "id": "emp-013",
            "name": "Omar Boukili",
            "username": "omar.boukili",
            "email": "omar.boukili@gmao.com",
            "role": EmployeeRole.TECHNICIAN,
            "position": "Spécialiste Sécurité",
            "department": "Safety",
            "completed_tasks": 71,
            "efficiency_rating": 87.0,
            "specializations": ["Safety", "Sécurité"]
        }
    ]
    
    for emp_data in employees:
        employee = EmployeeDB(**emp_data)
        db.add(employee)

def create_default_users(db: Session):
    """Create default users for authentication"""
    from passlib.context import CryptContext
    
    pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
    
    users = [
        {
            "id": "user-admin-001",
            "username": "admin",
            "email": "admin@gmao.com",
            "full_name": "Administrator",
            "hashed_password": pwd_context.hash("admin123"),
            "role": EmployeeRole.ADMINISTRATOR,
            "is_active": True,
            "is_verified": True,
            "department": "Administration",
            "position": "System Administrator"
        },
        {
            "id": "user-ibrahim-001",
            "username": "ibrahimelmao101",
            "email": "ibrahim@gmao.com",
            "full_name": "Ibrahim Elmahantari",
            "hashed_password": pwd_context.hash("ibrahim123"),
            "role": EmployeeRole.ADMINISTRATOR,
            "is_active": True,
            "is_verified": True,
            "department": "Technical",
            "position": "Technical Administrator"
        }
    ]
    
    for user_data in users:
        user = UserDB(**user_data)
        db.add(user)

def load_equipment_from_mock_data(db: Session):
    """Load equipment from mock data file"""
    import json
    
    mock_data_path = os.path.join(os.path.dirname(__file__), "..", "data", "mock_data.json")
    
    try:
        with open(mock_data_path, 'r', encoding='utf-8') as f:
            equipment_data = json.load(f)
        
        for eq_data in equipment_data:
            # Map the mock data to our database model
            equipment = EquipmentDB(
                id=f"eq-{str(uuid4())}",
                guid=eq_data.get("guid", str(uuid4())),
                nom_equipement=eq_data["nom_equipement"],
                code=eq_data.get("code"),
                type_ifc=eq_data.get("type_ifc"),
                type_equipement_coswin=eq_data.get("type_equipement_coswin"),
                location_code=eq_data["parent_geo"]["code"],
                status=EquipmentStatus.OPERATIONAL,
                manufacturer=eq_data.get("manufacturer"),
                model=eq_data.get("model"),
                anomalies_possibles=eq_data.get("anomalies_possibles", [])
            )
            db.add(equipment)
        
        print(f"✅ Équipements (FR) ajoutés avec succès")
        
    except FileNotFoundError:
        print(f"⚠️  Mock data file not found: {mock_data_path}")
    except Exception as e:
        print(f"❌ Error loading equipment data: {e}")

# Test database connection
class TestTable(Base):
    __tablename__ = "test_table"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    timestamp = Column(DateTime, default=datetime.utcnow)