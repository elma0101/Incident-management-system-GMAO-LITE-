# crud.py - CRUD operations for all entities
from sqlalchemy.orm import Session
from sqlalchemy import and_, or_, desc, asc, func, extract
from typing import List, Optional, Dict, Any
from datetime import datetime, date, timedelta
from uuid import uuid4
import json
from pydantic import ValidationError

# Import database models
from database import (
    EquipmentDB, TaskDB, EmployeeDB, InventoryItemDB, 
    LocationDB, DemandeInterventionDB,
    TaskTimeLogDB, TaskPerformerDB, TaskAttachmentDB, TaskMaterialUsedDB,
    InterventionRequestDB
)

# Import Pydantic models
from models import (
    Equipment, EquipmentCreate, EquipmentUpdate,
    Task, TaskCreate, TaskUpdate, TaskStatus,
    Employee, EmployeeCreate, EmployeeUpdate,
    InventoryItem, InventoryItemCreate, InventoryItemUpdate,
    DemandeIntervention, DemandeInterventionResponse,
    Priority, EquipmentStatus,
    TaskStartRequest, TaskStopRequest, TaskPerformerCreate,
    TaskMaterialUsedCreate, TaskAttachmentCreate,
    LocationCreate, LocationUpdate,
    InterventionRequestCreate, InterventionRequest
)

# ========================================
# EQUIPMENT CRUD OPERATIONS
# ========================================

class EquipmentCRUD:
    
    @staticmethod
    def get_all(db: Session, skip: int = 0, limit: int = 100) -> List[EquipmentDB]:
        """Get all equipment with pagination"""
        return db.query(EquipmentDB).offset(skip).limit(limit).all()
    
    @staticmethod
    def get_by_id(db: Session, equipment_id: str) -> Optional[EquipmentDB]:
        """Get equipment by ID"""
        return db.query(EquipmentDB).filter(EquipmentDB.id == equipment_id).first()
    
    @staticmethod
    def get_by_guid(db: Session, guid: str) -> Optional[EquipmentDB]:
        """Get equipment by GUID"""
        return db.query(EquipmentDB).filter(EquipmentDB.guid == guid).first()
    
    @staticmethod
    def create(db: Session, equipment: EquipmentCreate, user_id: str = None) -> EquipmentDB:
        """Create new equipment"""
        from uuid import uuid4
        from datetime import datetime, timedelta
        
        # Determine location code
        location_code = 'BLD-A-F1-L-CVCD'  # Default location
        if equipment.parent_geo:
            location_code = equipment.parent_geo.code
        elif equipment.location_code:
            location_code = equipment.location_code
        
        db_equipment = EquipmentDB(
            id=str(uuid4()),
            guid=equipment.guid or str(uuid4()),
            nom_equipement=equipment.nom_equipement,
            code=equipment.code,
            type_ifc=equipment.type_ifc or "IfcBuildingElementProxy",
            type_equipement_coswin=equipment.type_equipement_coswin or "GENERIC",
            location_code=location_code,
            status='operational', # Default status
            manufacturer=equipment.manufacturer,
            model=equipment.model,
            serial_number=equipment.serial_number,
            installation_date=equipment.installation_date,
            warranty_expiry=equipment.warranty_expiry,
            maintenance_interval_days=30, # Default maintenance interval
            anomalies_possibles=equipment.anomalies_possibles or [],
            created_by=user_id
        )
        
        db.add(db_equipment)
        db.commit()
        db.refresh(db_equipment)
        return db_equipment
    
    @staticmethod
    def update(db: Session, db_equipment: EquipmentDB, equipment_update: EquipmentUpdate, user_id: str = None) -> Optional[EquipmentDB]:
        """Update equipment"""
        if not db_equipment:
            return None
        
        update_data = equipment_update.dict(exclude_unset=True)
        for field, value in update_data.items():
            if field == "parent_geo" and value:
                # Validate location update
                location = db.query(LocationDB).filter(LocationDB.code == value.code).first()
                if not location:
                    raise ValueError("Location not found")
                db_equipment.location_code = value.code
            else:
                setattr(db_equipment, field, value)
        
        db_equipment.updated_by = user_id
        db_equipment.updated_at = datetime.utcnow()
        
        db.commit()
        db.refresh(db_equipment)
        return db_equipment
    
    @staticmethod
    def delete(db: Session, equipment_id: str, user_id: str = None) -> bool:
        """Delete equipment"""
        db_equipment = db.query(EquipmentDB).filter(EquipmentDB.id == equipment_id).first()
        if db_equipment:
            db.delete(db_equipment)
            db.commit()
            return True
        return False
    
    @staticmethod
    def search(db: Session, query: str, skip: int = 0, limit: int = 100) -> List[EquipmentDB]:
        """Search equipment by name, code, or type"""
        return db.query(EquipmentDB).filter(
            or_(
                EquipmentDB.nom_equipement.contains(query),
                EquipmentDB.code.contains(query),
                EquipmentDB.type_equipement_coswin.contains(query)
            )
        ).offset(skip).limit(limit).all()
    
    @staticmethod
    def get_by_status(db: Session, status: EquipmentStatus) -> List[EquipmentDB]:
        """Get equipment by status"""
        return db.query(EquipmentDB).filter(EquipmentDB.status == status).all()
    
    @staticmethod
    def export_to_csv(db: Session) -> str:
        """Export all equipment data to CSV format"""
        import csv
        from io import StringIO
        
        # Get all equipment with their locations
        equipment_list = db.query(EquipmentDB).join(
            LocationDB,
            EquipmentDB.location_code == LocationDB.code,
            isouter=True
        ).all()
        
        # Create a string buffer to write CSV data
        output = StringIO()
        writer = csv.writer(output)
        
        # Write header
        headers = [
            "ID",
            "GUID",
            "Nom Équipement",
            "Code",
            "Type IFC",
            "Type Équipement Coswin",
            "Emplacement",
            "Bâtiment",
            "Étage",
            "Zone",
            "Statut",
            "Fabricant",
            "Modèle",
            "Numéro de série",
            "Date d'installation",
            "Date d'expiration garantie",
            "Anomalies possibles",
            "Intervalle maintenance (jours)",
            "Dernière maintenance",
            "Prochaine maintenance",
            "Heures d'arrêt",
            "Tâches de maintenance totales",
            "Score de fiabilité",
            "Niveau de criticité",
            "Centre de coût",
            "Valeur d'actif",
            "Notes"
        ]
        writer.writerow(headers)
        
        # Write data rows
        for eq in equipment_list:
            location = getattr(eq, 'location', None)
            row = [
                eq.id,
                eq.guid,
                eq.nom_equipement,
                eq.code,
                eq.type_ifc,
                eq.type_equipement_coswin,
                eq.location_code,
                getattr(location, 'batiment', ''),
                getattr(location, 'etage', ''),
                getattr(location, 'zone', ''),
                eq.status,
                eq.manufacturer,
                eq.model,
                eq.serial_number,
                eq.installation_date.strftime('%Y-%m-%d') if eq.installation_date else '',
                eq.warranty_expiry.strftime('%Y-%m-%d') if eq.warranty_expiry else '',
                '; '.join(eq.anomalies_possibles) if eq.anomalies_possibles else '',
                eq.maintenance_interval_days,
                eq.last_maintenance_date.strftime('%Y-%m-%d') if eq.last_maintenance_date else '',
                eq.next_maintenance_date.strftime('%Y-%m-%d') if eq.next_maintenance_date else '',
                eq.downtime_hours,
                eq.total_maintenance_tasks,
                eq.reliability_score,
                eq.criticality_level,
                eq.cost_center,
                eq.asset_value,
                eq.notes
            ]
            writer.writerow(row)
        
        return output.getvalue()

# ========================================
# TASK CRUD OPERATIONS
# ========================================

class TaskCRUD:
    
    @staticmethod
    def get_all(db: Session, skip: int = 0, limit: int = 100) -> List[TaskDB]:
        """Get all tasks with pagination"""
        return db.query(TaskDB).order_by(desc(TaskDB.scheduled_date)).offset(skip).limit(limit).all()
    
    @staticmethod
    def get_by_id(db: Session, task_id: str) -> Optional[TaskDB]:
        """Get task by ID"""
        return db.query(TaskDB).filter(TaskDB.id == task_id).first()
    
    @staticmethod
    def create(db: Session, task: TaskCreate, user_id: str = None) -> TaskDB:
        """Create new task"""
        from uuid import uuid4
        
        # Get equipment and assignee names for denormalization
        equipment = db.query(EquipmentDB).filter(EquipmentDB.id == task.equipment_id).first()
        equipment_name = equipment.nom_equipement if equipment else None
        
        assignee_name = None
        if task.assignee_id:
            assignee = db.query(EmployeeDB).filter(EmployeeDB.id == task.assignee_id).first()
            assignee_name = assignee.name if assignee else None
        
        db_task = TaskDB(
            id=str(uuid4()),
            title=task.title,
            description=task.description,
            priority=task.priority,
            type=task.type,
            assignee_id=task.assignee_id,
            assignee_name=assignee_name,
            equipment_id=task.equipment_id,
            equipment_name=equipment_name,
            location=task.location,
            scheduled_date=task.scheduled_date,
            estimated_duration=task.estimated_duration,
            is_urgent=task.is_urgent,
            work_instructions=task.work_instructions,
            safety_requirements=task.safety_requirements or [],
            created_by=user_id
        )
        
        db.add(db_task)
        
        # Update employee active tasks count
        if task.assignee_id:
            assignee = db.query(EmployeeDB).filter(EmployeeDB.id == task.assignee_id).first()
            if assignee:
                assignee.active_tasks += 1
        
        db.commit()
        db.refresh(db_task)
        return db_task
    
    @staticmethod
    def update(db: Session, task_id: str, task_update: TaskUpdate, user_id: str = None) -> Optional[TaskDB]:
        """Update task"""
        db_task = db.query(TaskDB).filter(TaskDB.id == task_id).first()
        if not db_task:
            return None
        
        old_assignee_id = db_task.assignee_id
        old_status = db_task.status
        
        update_data = task_update.dict(exclude_unset=True)
        for field, value in update_data.items():
            setattr(db_task, field, value)
        
        # Update denormalized assignee name if assignee changed
        if "assignee_id" in update_data and update_data["assignee_id"]:
            assignee = db.query(EmployeeDB).filter(EmployeeDB.id == update_data["assignee_id"]).first()
            db_task.assignee_name = assignee.name if assignee else None
        
        # Handle status changes
        if "status" in update_data:
            new_status = update_data["status"]
            
            # Set completion timestamp
            if new_status == TaskStatus.COMPLETED and old_status != TaskStatus.COMPLETED:
                db_task.completed_at = datetime.utcnow()
                
                # Update employee metrics
                if db_task.assignee_id:
                    assignee = db.query(EmployeeDB).filter(EmployeeDB.id == db_task.assignee_id).first()
                    if assignee:
                        assignee.active_tasks = max(0, assignee.active_tasks - 1)
                        assignee.completed_tasks += 1
            
            # Set started timestamp
            if new_status == TaskStatus.IN_PROGRESS and old_status not in [TaskStatus.IN_PROGRESS, TaskStatus.COMPLETED]:
                db_task.started_at = datetime.utcnow()
        
        # Handle assignee changes
        if old_assignee_id != db_task.assignee_id:
            # Decrease old assignee's active tasks
            if old_assignee_id:
                old_assignee = db.query(EmployeeDB).filter(EmployeeDB.id == old_assignee_id).first()
                if old_assignee:
                    old_assignee.active_tasks = max(0, old_assignee.active_tasks - 1)
            
            # Increase new assignee's active tasks
            if db_task.assignee_id and db_task.status not in [TaskStatus.COMPLETED, TaskStatus.CANCELED]:
                new_assignee = db.query(EmployeeDB).filter(EmployeeDB.id == db_task.assignee_id).first()
                if new_assignee:
                    new_assignee.active_tasks += 1
        
        db_task.updated_by = user_id
        db_task.updated_at = datetime.utcnow()
        
        db.commit()
        db.refresh(db_task)
        return db_task

    # --- Time tracking ---
    @staticmethod
    def start(db: Session, task_id: str, payload: TaskStartRequest, user_id: str = None) -> Optional[TaskDB]:
        task = db.query(TaskDB).filter(TaskDB.id == task_id).first()
        if not task:
            return None
        # If not already started, set started_at
        if task.started_at is None:
            task.started_at = datetime.utcnow()
            task.status = TaskStatus.IN_PROGRESS
        # Create a new time log row
        log = TaskTimeLogDB(
            id=str(uuid4()),
            task_id=task.id,
            performer_id=payload.performer_id,
            started_at=datetime.utcnow(),
            note=payload.note,
            created_by=user_id
        )
        db.add(log)
        task.updated_by = user_id
        task.updated_at = datetime.utcnow()
        db.commit()
        db.refresh(task)
        return task

    @staticmethod
    def stop(db: Session, task_id: str, payload: TaskStopRequest, user_id: str = None) -> Optional[TaskDB]:
        task = db.query(TaskDB).filter(TaskDB.id == task_id).first()
        if not task:
            return None
        # Find the latest open timelog for this task (and performer if provided)
        query = db.query(TaskTimeLogDB).filter(TaskTimeLogDB.task_id == task.id, TaskTimeLogDB.stopped_at == None)
        if payload.performer_id:
            query = query.filter(TaskTimeLogDB.performer_id == payload.performer_id)
        log = query.order_by(desc(TaskTimeLogDB.started_at)).first()
        if log:
            log.stopped_at = datetime.utcnow()
            log.duration_min = int((log.stopped_at - log.started_at).total_seconds() // 60)
            log.updated_by = user_id
        # Update task actual duration (sum of all logs)
        total = db.query(func.coalesce(func.sum(TaskTimeLogDB.duration_min), 0)).filter(TaskTimeLogDB.task_id == task.id).scalar() or 0
        task.actual_duration = int(total)
        # Optionally mark task as completed if requested via status later
        task.updated_by = user_id
        task.updated_at = datetime.utcnow()
        db.commit()
        db.refresh(task)
        return task

    # --- Performers ---
    @staticmethod
    def add_performer(db: Session, task_id: str, performer: TaskPerformerCreate, user_id: str = None) -> Optional[TaskPerformerDB]:
        task = db.query(TaskDB).filter(TaskDB.id == task_id).first()
        if not task:
            return None
        rec = TaskPerformerDB(
            id=str(uuid4()),
            task_id=task.id,
            employee_id=performer.employee_id,
            role_in_task=performer.role_in_task,
            created_by=user_id
        )
        db.add(rec)
        db.commit()
        db.refresh(rec)
        return rec

    @staticmethod
    def remove_performer(db: Session, task_id: str, performer_id: str) -> bool:
        rec = db.query(TaskPerformerDB).filter(TaskPerformerDB.task_id == task_id, TaskPerformerDB.id == performer_id).first()
        if not rec:
            return False
        db.delete(rec)
        db.commit()
        return True

    # --- Reads ---
    @staticmethod
    def list_time_logs(db: Session, task_id: str) -> List[TaskTimeLogDB]:
        return db.query(TaskTimeLogDB).filter(TaskTimeLogDB.task_id == task_id).order_by(desc(TaskTimeLogDB.started_at)).all()

    @staticmethod
    def list_performers(db: Session, task_id: str) -> List[TaskPerformerDB]:
        return db.query(TaskPerformerDB).filter(TaskPerformerDB.task_id == task_id).all()

    # --- Materials ---
    @staticmethod
    def add_material(db: Session, task_id: str, payload: TaskMaterialUsedCreate, user_id: str = None) -> Optional[TaskMaterialUsedDB]:
        task = db.query(TaskDB).filter(TaskDB.id == task_id).first()
        if not task:
            return None
        rec = TaskMaterialUsedDB(
            id=str(uuid4()),
            task_id=task.id,
            inventory_item_id=payload.inventory_item_id,
            material_name=payload.material_name,
            quantity=payload.quantity,
            unit_cost=payload.unit_cost,
            total_cost=payload.total_cost,
            created_by=user_id
        )
        db.add(rec)
        # Update task cost_materials if provided
        if payload.total_cost is not None:
            task.cost_materials = (task.cost_materials or 0) + payload.total_cost
            task.cost_total = (task.cost_total or 0) + payload.total_cost
        db.commit()
        db.refresh(rec)
        return rec

    @staticmethod
    def remove_material(db: Session, task_id: str, material_id: str) -> bool:
        rec = db.query(TaskMaterialUsedDB).filter(TaskMaterialUsedDB.task_id == task_id, TaskMaterialUsedDB.id == material_id).first()
        if not rec:
            return False
        db.delete(rec)
        db.commit()
        return True
    
    @staticmethod
    def list_materials(db: Session, task_id: str) -> List[TaskMaterialUsedDB]:
        return db.query(TaskMaterialUsedDB).filter(TaskMaterialUsedDB.task_id == task_id).all()

    # --- Attachments ---
    @staticmethod
    def add_attachment(db: Session, task_id: str, payload: TaskAttachmentCreate, user_id: str = None) -> Optional[TaskAttachmentDB]:
        task = db.query(TaskDB).filter(TaskDB.id == task_id).first()
        if not task:
            return None
        rec = TaskAttachmentDB(
            id=str(uuid4()),
            task_id=task.id,
            url=payload.url,
            filename=payload.filename,
            content_type=payload.content_type,
            uploaded_by=payload.uploaded_by,
            created_by=user_id
        )
        db.add(rec)
        db.commit()
        db.refresh(rec)
        return rec

    @staticmethod
    def remove_attachment(db: Session, task_id: str, attachment_id: str) -> bool:
        rec = db.query(TaskAttachmentDB).filter(TaskAttachmentDB.task_id == task_id, TaskAttachmentDB.id == attachment_id).first()
        if not rec:
            return False
        db.delete(rec)
        db.commit()
        return True
    
    @staticmethod
    def list_attachments(db: Session, task_id: str) -> List[TaskAttachmentDB]:
        return db.query(TaskAttachmentDB).filter(TaskAttachmentDB.task_id == task_id).all()
    
    @staticmethod
    def delete(db: Session, task_id: str) -> bool:
        """Delete task"""
        db_task = db.query(TaskDB).filter(TaskDB.id == task_id).first()
        if db_task:
            # Update assignee's active tasks count
            if db_task.assignee_id and db_task.status not in [TaskStatus.COMPLETED, TaskStatus.CANCELED]:
                assignee = db.query(EmployeeDB).filter(EmployeeDB.id == db_task.assignee_id).first()
                if assignee:
                    assignee.active_tasks = max(0, assignee.active_tasks - 1)
            
            db.delete(db_task)
            db.commit()
            return True
        return False
    
    @staticmethod
    def get_by_status(db: Session, status: TaskStatus) -> List[TaskDB]:
        """Get tasks by status"""
        return db.query(TaskDB).filter(TaskDB.status == status).all()
    
    @staticmethod
    def get_by_assignee(db: Session, assignee_id: str) -> List[TaskDB]:
        """Get tasks assigned to a specific employee"""
        return db.query(TaskDB).filter(TaskDB.assignee_id == assignee_id).all()
    
    @staticmethod
    def get_by_equipment(db: Session, equipment_id: str) -> List[TaskDB]:
        """Get tasks for a specific equipment"""
        return db.query(TaskDB).filter(TaskDB.equipment_id == equipment_id).all()
    
    @staticmethod
    def get_urgent_tasks(db: Session) -> List[TaskDB]:
        """Get all urgent tasks"""
        return db.query(TaskDB).filter(
            and_(
                TaskDB.is_urgent == True,
                TaskDB.status.in_([TaskStatus.UPCOMING, TaskStatus.IN_PROGRESS])
            )
        ).all()
    
    @staticmethod
    def get_overdue_tasks(db: Session) -> List[TaskDB]:
        """Get overdue tasks"""
        now = datetime.utcnow()
        return db.query(TaskDB).filter(
            and_(
                TaskDB.scheduled_date < now,
                TaskDB.status.in_([TaskStatus.UPCOMING, TaskStatus.IN_PROGRESS])
            )
        ).all()
    
    @staticmethod
    def get_tasks_by_date_range(db: Session, start_date: date, end_date: date) -> List[TaskDB]:
        """Get tasks within a date range"""
        return db.query(TaskDB).filter(
            and_(
                func.date(TaskDB.scheduled_date) >= start_date,
                func.date(TaskDB.scheduled_date) <= end_date
            )
        ).all()

# ========================================
# EMPLOYEE CRUD OPERATIONS
# ========================================

class EmployeeCRUD:
    
    @staticmethod
    def get_all(db: Session, skip: int = 0, limit: int = 100) -> List[EmployeeDB]:
        """Get all employees with pagination"""
        return db.query(EmployeeDB).offset(skip).limit(limit).all()
    
    @staticmethod
    def get_by_id(db: Session, employee_id: str) -> Optional[EmployeeDB]:
        """Get employee by ID"""
        return db.query(EmployeeDB).filter(EmployeeDB.id == employee_id).first()
    
    @staticmethod
    def get_by_username(db: Session, username: str) -> Optional[EmployeeDB]:
        """Get employee by username"""
        return db.query(EmployeeDB).filter(EmployeeDB.username == username).first()
    
    @staticmethod
    def create(db: Session, employee: EmployeeCreate, user_id: str = None) -> EmployeeDB:
        """Create new employee"""
        from uuid import uuid4
        
        db_employee = EmployeeDB(
            id=str(uuid4()),
            name=employee.name,
            username=employee.username,
            email=employee.email,
            role=employee.role,
            position=employee.position,
            skills=employee.skills or [],
            created_by=user_id
        )
        
        db.add(db_employee)
        db.commit()
        db.refresh(db_employee)
        return db_employee
    
    @staticmethod
    def update(db: Session, employee_id: str, employee_update: EmployeeUpdate, user_id: str = None) -> Optional[EmployeeDB]:
        """Update employee"""
        db_employee = db.query(EmployeeDB).filter(EmployeeDB.id == employee_id).first()
        if not db_employee:
            return None
        
        update_data = employee_update.dict(exclude_unset=True)
        for field, value in update_data.items():
            setattr(db_employee, field, value)
        
        db_employee.updated_by = user_id
        db_employee.updated_at = datetime.utcnow()
        
        db.commit()
        db.refresh(db_employee)
        return db_employee
    
    @staticmethod
    def delete(db: Session, employee_id: str) -> bool:
        """Delete employee (soft delete by setting inactive)"""
        db_employee = db.query(EmployeeDB).filter(EmployeeDB.id == employee_id).first()
        if db_employee:
            db_employee.is_active = False
            db.commit()
            return True
        return False
    
    @staticmethod
    def get_active_employees(db: Session) -> List[EmployeeDB]:
        """Get all active employees"""
        return db.query(EmployeeDB).filter(EmployeeDB.is_active == True).all()
    
    @staticmethod
    def get_by_role(db: Session, role: str) -> List[EmployeeDB]:
        """Get employees by role"""
        return db.query(EmployeeDB).filter(EmployeeDB.role == role).all()

# ========================================
# INVENTORY CRUD OPERATIONS
# ========================================

class InventoryCRUD:
    
    @staticmethod
    def get_all(db: Session, skip: int = 0, limit: int = 100) -> List[InventoryItemDB]:
        """Get all inventory items with pagination"""
        return db.query(InventoryItemDB).offset(skip).limit(limit).all()
    
    @staticmethod
    def get_by_id(db: Session, item_id: str) -> Optional[InventoryItemDB]:
        """Get inventory item by ID"""
        return db.query(InventoryItemDB).filter(InventoryItemDB.id == item_id).first()
    
    @staticmethod
    def get_by_code(db: Session, code: str) -> Optional[InventoryItemDB]:
        """Get inventory item by code"""
        return db.query(InventoryItemDB).filter(InventoryItemDB.code == code).first()
    
    @staticmethod
    def create(db: Session, item: InventoryItemCreate, user_id: str = None) -> InventoryItemDB:
        """Create new inventory item"""
        from uuid import uuid4
        
        db_item = InventoryItemDB(
            id=str(uuid4()),
            title=item.title,
            code=item.code,
            description=item.description,
            type=item.type,
            available_quantity=item.available_quantity,
            minimum_quantity=item.minimum_quantity,
            warehouse=item.warehouse,
            unit=item.unit,
            created_by=user_id
        )
        
        db.add(db_item)
        db.commit()
        db.refresh(db_item)
        return db_item
    
    @staticmethod
    def update(db: Session, item_id: str, item_update: InventoryItemUpdate, user_id: str = None) -> Optional[InventoryItemDB]:
        """Update inventory item"""
        db_item = db.query(InventoryItemDB).filter(InventoryItemDB.id == item_id).first()
        if not db_item:
            return None
        
        update_data = item_update.dict(exclude_unset=True)
        for field, value in update_data.items():
            setattr(db_item, field, value)
        
        # Update total value if unit cost or quantity changed
        if hasattr(db_item, 'unit_cost') and db_item.unit_cost:
            db_item.total_value = db_item.available_quantity * db_item.unit_cost
        
        db_item.updated_by = user_id
        db_item.updated_at = datetime.utcnow()
        
        db.commit()
        db.refresh(db_item)
        return db_item
    
    @staticmethod
    def delete(db: Session, item_id: str) -> bool:
        """Delete inventory item"""
        db_item = db.query(InventoryItemDB).filter(InventoryItemDB.id == item_id).first()
        if db_item:
            db.delete(db_item)
            db.commit()
            return True
        return False
    
    @staticmethod
    def get_low_stock_items(db: Session) -> List[InventoryItemDB]:
        """Get items with stock below minimum quantity"""
        return db.query(InventoryItemDB).filter(
            InventoryItemDB.available_quantity <= InventoryItemDB.minimum_quantity
        ).all()
    
    @staticmethod
    def search(db: Session, query: str) -> List[InventoryItemDB]:
        """Search inventory items"""
        return db.query(InventoryItemDB).filter(
            or_(
                InventoryItemDB.title.contains(query),
                InventoryItemDB.code.contains(query),
                InventoryItemDB.description.contains(query)
            )
        ).all()

# ========================================
# DEMANDE INTERVENTION CRUD (Legacy Support)
# ========================================

class DemandeInterventionCRUD:
    
    @staticmethod
    def create(db: Session, demande: DemandeIntervention) -> DemandeInterventionDB:
        """Create new demande intervention"""
        from uuid import uuid4
        
        db_demande = DemandeInterventionDB(
            id=str(uuid4()),
            guid=demande.guid,
            nom_equipement=demande.nom_equipement,
            anomalie_selectionnee=demande.anomalie_selectionnee,
            description_supplementaire=demande.description_supplementaire,
            date_creation=demande.date_creation,
            media_urls=demande.media_urls
        )
        
        db.add(db_demande)
        db.commit()
        db.refresh(db_demande)
        return db_demande
    
    @staticmethod
    def get_all(db: Session) -> List[DemandeInterventionDB]:
        """Get all demandes intervention"""
        return db.query(DemandeInterventionDB).order_by(desc(DemandeInterventionDB.created_at)).all()
    
    @staticmethod
    def get_by_id(db: Session, demande_id: str) -> Optional[DemandeInterventionDB]:
        """Get demande intervention by ID"""
        return db.query(DemandeInterventionDB).filter(DemandeInterventionDB.id == demande_id).first()
    
    @staticmethod
    def delete(db: Session, demande_id: str) -> bool:
        """Delete demande intervention"""
        db_demande = db.query(DemandeInterventionDB).filter(DemandeInterventionDB.id == demande_id).first()
        if db_demande:
            db.delete(db_demande)
            db.commit()
            return True
        return False

# ========================================
# INTERVENTION REQUEST CRUD (New Functional Model)
# ========================================

class InterventionRequestCRUD:
    
    @staticmethod
    def create(db: Session, request_data: InterventionRequestCreate, equipment_id: str, location_code: str, sender_user_id: str = None) -> 'InterventionRequestDB':
        """Create new intervention request"""
        from uuid import uuid4
        from database import InterventionRequestDB
        from models import RequestStatus

        db_request = InterventionRequestDB(
            id=str(uuid4()),
            equipment_reference=request_data.equipment_reference,
            equipment_name=request_data.equipment_name,
            symptoms=request_data.symptoms,
            description=request_data.description,
            sender_name=request_data.sender_name,
            sender_contact=request_data.sender_contact,
            sender_department=request_data.sender_department,
            equipment_id=equipment_id,
            location_code=location_code,
            status=RequestStatus.SUBMITTED,  # Use proper enum value
            created_by=sender_user_id
        )

        db.add(db_request)
        db.commit()
        db.refresh(db_request)
        return db_request
    
    @staticmethod
    def list_all(db: Session) -> List['InterventionRequestDB']:
        """Get all intervention requests"""
        from database import InterventionRequestDB
        return db.query(InterventionRequestDB).order_by(desc(InterventionRequestDB.created_at)).all()
    
    @staticmethod
    def get_by_id(db: Session, request_id: str) -> Optional['InterventionRequestDB']:
        """Get intervention request by ID"""
        from database import InterventionRequestDB
        return db.query(InterventionRequestDB).filter(InterventionRequestDB.id == request_id).first()
    
    @staticmethod
    def update_status(db: Session, request_id: str, status: str, confirmed_by: str = None, created_task_id: str = None) -> Optional['InterventionRequestDB']:
        """Update intervention request status"""
        from database import InterventionRequestDB
        
        db_request = db.query(InterventionRequestDB).filter(InterventionRequestDB.id == request_id).first()
        if not db_request:
            return None
        
        db_request.status = status
        if confirmed_by:
            db_request.confirmed_by = confirmed_by
            db_request.confirmed_at = datetime.utcnow()
        if created_task_id:
            db_request.created_task_id = created_task_id
        
        db.commit()
        db.refresh(db_request)
        return db_request

# ========================================
# ANALYTICS CRUD OPERATIONS
# ========================================

class AnalyticsCRUD:
    
    @staticmethod
    def get_task_status_summary(db: Session, start_date: date = None, end_date: date = None) -> Dict[str, int]:
        """Get task status summary"""
        query = db.query(TaskDB.status, func.count(TaskDB.id))
        
        if start_date and end_date:
            query = query.filter(
                and_(
                    func.date(TaskDB.created_at) >= start_date,
                    func.date(TaskDB.created_at) <= end_date
                )
            )
        
        results = query.group_by(TaskDB.status).all()
        return {status.value: count for status, count in results}
    
    @staticmethod
    def get_equipment_downtime_stats(db: Session, start_date: date = None, end_date: date = None) -> List[Dict[str, Any]]:
        """Get equipment downtime statistics"""
        query = db.query(
            EquipmentDB.id,
            EquipmentDB.nom_equipement,
            func.sum(TaskDB.downtime_caused).label('total_downtime'),
            func.count(TaskDB.id).label('incident_count')
        ).join(TaskDB, EquipmentDB.id == TaskDB.equipment_id)
        
        if start_date and end_date:
            query = query.filter(
                and_(
                    func.date(TaskDB.created_at) >= start_date,
                    func.date(TaskDB.created_at) <= end_date
                )
            )
        
        results = query.group_by(EquipmentDB.id, EquipmentDB.nom_equipement).all()
        
        return [
            {
                "equipment_id": result.id,
                "equipment_name": result.nom_equipement,
                "total_downtime_minutes": result.total_downtime or 0,
                "incident_count": result.incident_count
            }
            for result in results
        ]
    
    @staticmethod
    def get_employee_performance_stats(db: Session) -> List[Dict[str, Any]]:
        """Get employee performance statistics"""
        results = db.query(
            EmployeeDB.id,
            EmployeeDB.name,
            EmployeeDB.active_tasks,
            EmployeeDB.completed_tasks,
            EmployeeDB.efficiency_rating
        ).filter(EmployeeDB.is_active == True).all()
        
        return [
            {
                "employee_id": result.id,
                "name": result.name,
                "active_tasks": result.active_tasks,
                "completed_tasks": result.completed_tasks,
                "efficiency_rating": result.efficiency_rating
            }
            for result in results
        ]
    
    @staticmethod
    def get_maintenance_costs(db: Session, start_date: date = None, end_date: date = None) -> Dict[str, float]:
        """Get maintenance cost summary"""
        query = db.query(
            func.sum(TaskDB.cost_total).label('total_cost'),
            func.sum(TaskDB.cost_labor).label('labor_cost'),
            func.sum(TaskDB.cost_materials).label('materials_cost')
        )
        
        if start_date and end_date:
            query = query.filter(
                and_(
                    func.date(TaskDB.created_at) >= start_date,
                    func.date(TaskDB.created_at) <= end_date
                )
            )
        
        result = query.first()
        
        return {
            "total_cost": result.total_cost or 0.0,
            "labor_cost": result.labor_cost or 0.0,
            "materials_cost": result.materials_cost or 0.0
        }

# ========================================
# LOCATION CRUD
# ========================================

class LocationCRUD:
    @staticmethod
    def list_all(db: Session) -> List[LocationDB]:
        return db.query(LocationDB).all()

    @staticmethod
    def get_by_code(db: Session, code: str) -> Optional[LocationDB]:
        return db.query(LocationDB).filter(LocationDB.code == code).first()

    @staticmethod
    def create(db: Session, payload: LocationCreate) -> LocationDB:
        loc = LocationDB(
            code=payload.code,
            nom=payload.nom,
            etage=payload.etage,
            batiment=payload.batiment,
            zone=payload.zone,
            description=payload.description,
            type=payload.type,
            parent_code=payload.parent_code,
        )
        if payload.parent_code:
            parent = db.query(LocationDB).filter(LocationDB.code == payload.parent_code).first()
            if parent and parent.path:
                loc.path = f"{parent.path}/{payload.code}"
            elif parent:
                loc.path = f"/{parent.code}/{payload.code}"
        else:
            loc.path = f"/{payload.code}"
        db.add(loc)
        db.commit()
        db.refresh(loc)
        return loc

    @staticmethod
    def update(db: Session, code: str, payload: LocationUpdate) -> Optional[LocationDB]:
        loc = db.query(LocationDB).filter(LocationDB.code == code).first()
        if not loc:
            return None
        for field, value in payload.dict(exclude_unset=True).items():
            setattr(loc, field, value)
        if 'parent_code' in payload.dict(exclude_unset=True):
            if loc.parent_code:
                parent = db.query(LocationDB).filter(LocationDB.code == loc.parent_code).first()
                if parent and parent.path:
                    loc.path = f"{parent.path}/{loc.code}"
                elif parent:
                    loc.path = f"/{parent.code}/{loc.code}"
            else:
                loc.path = f"/{loc.code}"
        db.commit()
        db.refresh(loc)
        return loc

    @staticmethod
    def get_tree(db: Session) -> List[dict]:
        items = db.query(LocationDB).all()
        nodes = {l.code: {"code": l.code, "nom": l.nom, "type": l.type, "children": []} for l in items}
        roots = []
        for l in items:
            node = nodes[l.code]
            if l.parent_code and l.parent_code in nodes:
                nodes[l.parent_code]["children"].append(node)
            else:
                roots.append(node)
        return roots
