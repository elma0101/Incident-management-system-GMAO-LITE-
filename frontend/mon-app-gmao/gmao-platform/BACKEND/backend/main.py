# main.py - Enhanced GMAO Platform API with full CRUD operations
import json
import re
from fastapi import FastAPI, HTTPException, UploadFile, File, Depends, Query, status, WebSocket, WebSocketDisconnect, Request
from fastapi.responses import JSONResponse, StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
import io
import csv
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, date, timedelta
from uuid import uuid4
import os

# Import database and models
from database import get_db, init_database, get_database_stats
from models import (
    # Equipment models
    Equipment, EquipmentCreate, EquipmentUpdate,
    # Task models  
    Task, TaskCreate, TaskUpdate, TaskStatus, TaskType, Priority,
    # Employee models
    Employee, EmployeeCreate, EmployeeUpdate, EmployeeRole,
    # Authentication models
    UserCreate, UserUpdate, UserResponse, UserProfile,
    LoginRequest, LoginResponse, TokenRefreshRequest, TokenRefreshResponse,
    ChangePasswordRequest, ResetPasswordRequest, ResetPasswordConfirm,
    # Inventory models
    InventoryItem, InventoryItemCreate, InventoryItemUpdate,
    # Analytics models
    KPIMetrics, TaskStatusSummary, EquipmentDowntimeReport,
    # Response models
    PaginatedResponse, APIResponse,
    # Legacy models
    DemandeIntervention, DemandeInterventionResponse, ConfirmInterventionRequest,
    InterventionRequest, InterventionRequestCreate,
    TaskStartRequest, TaskStopRequest, TaskPerformerCreate,
    TaskMaterialUsedCreate, TaskAttachmentCreate,
    LocationCreate, LocationUpdate, RequestStatus
)
from crud import (
    EquipmentCRUD, TaskCRUD, InventoryCRUD, EmployeeCRUD,
    DemandeInterventionCRUD, AnalyticsCRUD, LocationCRUD, InterventionRequestCRUD
)
from auth import (
    AuthManager, get_current_user, get_current_active_user, get_current_user_optional,
    require_admin, require_supervisor_or_admin, ACCESS_TOKEN_EXPIRE_MINUTES
)
from notifications import manager, build_task_notification

# ========================================
# SERIALIZATION HELPERS
# ========================================

def serialize_equipment(db_equipment):
    """Map EquipmentDB to Equipment response schema with parent_geo."""
    # Import here to avoid circulars at module import time
    from database import LocationDB
    location = getattr(db_equipment, 'location', None)
    parent_geo = None
    if location is not None:
        parent_geo = {
            "code": location.code,
            "nom": location.nom,
            "etage": location.etage,
            "batiment": location.batiment,
            "zone": location.zone,
            "description": location.description,
            "type": getattr(location, 'type', None),
            "parent_code": getattr(location, 'parent_code', None),
            "path": getattr(location, 'path', None),
        }
    return {
        "id": db_equipment.id,
        "created_at": db_equipment.created_at,
        "updated_at": db_equipment.updated_at,
        "created_by": db_equipment.created_by,
        "updated_by": db_equipment.updated_by,
        "guid": db_equipment.guid,
        "nom_equipement": db_equipment.nom_equipement,
        "code": db_equipment.code,
        "type_ifc": db_equipment.type_ifc,
        "type_equipement_coswin": db_equipment.type_equipement_coswin,
        "parent_geo": parent_geo or {"code": db_equipment.location_code, "nom": db_equipment.location_code, "etage": None, "batiment": None, "zone": None, "description": None},
        "status": db_equipment.status,
        "manufacturer": db_equipment.manufacturer,
        "model": db_equipment.model,
        "serial_number": db_equipment.serial_number,
        "installation_date": db_equipment.installation_date,
        "warranty_expiry": db_equipment.warranty_expiry,
        "anomalies_possibles": db_equipment.anomalies_possibles or [],
        "maintenance_interval_days": db_equipment.maintenance_interval_days,
        "last_maintenance_date": db_equipment.last_maintenance_date,
        "next_maintenance_date": db_equipment.next_maintenance_date,
        "downtime_hours": db_equipment.downtime_hours,
        "total_maintenance_tasks": db_equipment.total_maintenance_tasks,
        "reliability_score": db_equipment.reliability_score,
        "criticality_level": db_equipment.criticality_level,
        "cost_center": db_equipment.cost_center,
        "asset_value": db_equipment.asset_value,
        "notes": db_equipment.notes,
    }

# ========================================
# FastAPI APP CONFIGURATION
# ========================================

app = FastAPI(
    title="GMAO Platform API",
    description="Computer-Aided Maintenance Management System API",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"http://localhost(:\d+)?",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize database on startup
@app.on_event("startup")
def startup_event():
    """Initialize database and load mock data on startup"""
    init_database()
    print("🚀 GMAO Platform API started successfully!")
    stats = get_database_stats()
    print("📊 Database Statistics:", stats)

# ========================================
# REAL-TIME NOTIFICATIONS (WebSocket)
# ========================================

@app.websocket("/ws/notifications")
async def websocket_notifications(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            # Keep connection alive; optionally receive pings from client
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)

# ========================================
# ROOT AND HEALTH ENDPOINTS
# ========================================

@app.get("/", response_model=APIResponse)
def read_root():
    """Root endpoint with API information"""
    return APIResponse(
        success=True,
        message="Bienvenue sur l\'API de la plateforme BIM-GMAO",
        data={
            "version": "1.0.0",
            "docs": "/docs",
            "status": "operational"
        }
    )

@app.get("/health")
def health_check():
    """Health check endpoint"""
    stats = get_database_stats()
    return {
        "status": "healthy",
        "timestamp": datetime.utcnow().isoformat(),
        "database": stats
    }

# ========================================
# EQUIPMENT ENDPOINTS
# ========================================

@app.get("/api/v1/equipment")
def get_all_equipment(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    search: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """Get all equipment with pagination and optional search"""
    if search:
        equipment_list = EquipmentCRUD.search(db, search)
    else:
        equipment_list = EquipmentCRUD.get_all(db, skip=skip, limit=limit)
    return [serialize_equipment(eq) for eq in equipment_list]

@app.get("/api/v1/equipment/{equipment_id}")
def get_equipment(equipment_id: str, db: Session = Depends(get_db)):
    """Get equipment by ID"""
    equipment = EquipmentCRUD.get_by_id(db, equipment_id)
    if not equipment:
        raise HTTPException(status_code=404, detail="Equipment not found")
    return serialize_equipment(equipment)

@app.get("/api/v1/equipment/export/csv")
def export_equipment_to_csv(db: Session = Depends(get_db)):
    """Export all equipment data to CSV"""
    from fastapi.responses import Response
    
    csv_data = EquipmentCRUD.export_to_csv(db)
    
    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={
            "Content-Disposition": "attachment; filename=equipment_export.csv"
        }
    )

@app.post("/api/v1/equipment", status_code=status.HTTP_201_CREATED)
def create_equipment(equipment: EquipmentCreate, db: Session = Depends(get_db), current_user=Depends(get_current_user_optional)):
    """Create new equipment"""
    # Check if equipment with same GUID already exists
    existing = EquipmentCRUD.get_by_guid(db, equipment.guid)
    if existing:
        raise HTTPException(status_code=400, detail="Equipment with this GUID already exists")
    
    created = EquipmentCRUD.create(db, equipment, user_id=current_user.id if current_user else None)
    return serialize_equipment(created)

@app.put("/api/v1/equipment/{equipment_id}")
def update_equipment(equipment_id: str, equipment: EquipmentUpdate, db: Session = Depends(get_db), current_user=Depends(get_current_user_optional)):
    """Update equipment"""
    existing = EquipmentCRUD.get_by_id(db, equipment_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Equipment not found")
    
    updated = EquipmentCRUD.update(db, existing, equipment, user_id=current_user.id if current_user else None)
    return serialize_equipment(updated)

@app.delete("/api/v1/equipment/{equipment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_equipment(equipment_id: str, db: Session = Depends(get_db), current_user=Depends(get_current_user_optional)):
    """Delete equipment"""
    existing = EquipmentCRUD.get_by_id(db, equipment_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Equipment not found")
    
    EquipmentCRUD.delete(db, equipment_id, user_id=current_user.id if current_user else None)
    return None

@app.get("/api/v1/equipment/export/csv")
def export_equipment_to_csv(db: Session = Depends(get_db)):
    """Export all equipment to a CSV file"""
    equipment_list = EquipmentCRUD.get_all(db, limit=1000)  # Adjust limit as needed
    
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Write header row
    writer.writerow([
        "ID", "Name", "Code", "Status", "Manufacturer", "Model", 
        "Serial Number", "Installation Date", "Location Code"
    ])
    
    # Write data rows
    for eq in equipment_list:
        writer.writerow([
            eq.id,
            eq.nom_equipement,
            eq.code,
            eq.status,
            eq.manufacturer,
            eq.model,
            eq.serial_number,
            eq.installation_date.isoformat() if eq.installation_date else "",
            eq.location_code
        ])
    
    output.seek(0)
    
    return StreamingResponse(
        iter([output.read()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=equipment_export_{datetime.utcnow().strftime('%Y-%m-%d')}.csv"}
    )

# ========================================
# QR CODE ENDPOINTS
# ========================================

@app.post("/api/v1/equipment/{equipment_id}/qr-code")
def generate_qr_code(equipment_id: str, db: Session = Depends(get_db)):
    """Generate QR code for equipment"""
    # Verify equipment exists
    equipment = EquipmentCRUD.get_by_id(db, equipment_id)
    if not equipment:
        raise HTTPException(status_code=404, detail="Equipment not found")
    
    # Generate QR code content
    import json
    from datetime import datetime
    
    qr_content = {
        "machine_id": equipment.id,
        "machine_code": equipment.code or equipment.guid,
        "machine_name": equipment.nom_equipement,
        "machine_url": f"http://localhost:5173/machines/{equipment.id}",
        "generated_at": datetime.utcnow().isoformat(),
        "platform": "GMAO Platform"
    }
    
    qr_content_string = json.dumps(qr_content, indent=2)
    
    # Return QR code data (frontend will generate the actual QR code image)
    return {
        "id": f"qr_{equipment.id}_{int(datetime.utcnow().timestamp())}",
        "equipment_id": equipment.id,
        "qr_code_content": qr_content_string,
        "qr_code_url": None,  # Frontend will generate this
        "created_at": datetime.utcnow().isoformat(),
        "download_url": f"/api/v1/equipment/{equipment_id}/qr-code/download"
    }

@app.get("/api/v1/equipment/{equipment_id}/qr-code")
def get_qr_code(equipment_id: str, db: Session = Depends(get_db)):
    """Get existing QR code for equipment"""
    # Verify equipment exists
    equipment = EquipmentCRUD.get_by_id(db, equipment_id)
    if not equipment:
        raise HTTPException(status_code=404, detail="Equipment not found")
    
    # Generate QR code content (same as POST for now, could be cached in future)
    import json
    from datetime import datetime
    
    qr_content = {
        "machine_id": equipment.id,
        "machine_code": equipment.code or equipment.guid,
        "machine_name": equipment.nom_equipement,
        "machine_url": f"http://localhost:5173/machines/{equipment.id}",
        "generated_at": datetime.utcnow().isoformat(),
        "platform": "GMAO Platform"
    }
    
    qr_content_string = json.dumps(qr_content, indent=2)
    
    return {
        "id": f"qr_{equipment.id}_{int(datetime.utcnow().timestamp())}",
        "equipment_id": equipment.id,
        "qr_code_content": qr_content_string,
        "qr_code_url": None,  # Frontend will generate this
        "created_at": datetime.utcnow().isoformat(),
        "download_url": f"/api/v1/equipment/{equipment_id}/qr-code/download"
    }

@app.get("/api/v1/equipment/{equipment_id}/qr-code/download")
def download_qr_code(equipment_id: str, format: str = Query("png", regex="^(png|pdf)$"), db: Session = Depends(get_db)):
    """Download QR code as PNG or PDF"""
    # Verify equipment exists
    equipment = EquipmentCRUD.get_by_id(db, equipment_id)
    if not equipment:
        raise HTTPException(status_code=404, detail="Equipment not found")
    
    # Generate QR code content
    import json
    from datetime import datetime
    import qrcode
    from io import BytesIO
    
    qr_content = {
        "machine_id": equipment.id,
        "machine_code": equipment.code or equipment.guid,
        "machine_name": equipment.nom_equipement,
        "machine_url": f"http://localhost:5173/machines/{equipment.id}",
        "generated_at": datetime.utcnow().isoformat(),
        "platform": "GMAO Platform"
    }
    
    qr_content_string = json.dumps(qr_content, indent=2)
    
    if format == "png":
        # Generate QR code image
        qr = qrcode.QRCode(
            version=1,
            error_correction=qrcode.constants.ERROR_CORRECT_M,
            box_size=10,
            border=4,
        )
        qr.add_data(qr_content_string)
        qr.make(fit=True)
        
        # Create image
        img = qr.make_image(fill_color="black", back_color="white")
        
        # Save to bytes
        img_buffer = BytesIO()
        img.save(img_buffer, format='PNG')
        img_buffer.seek(0)
        
        # Generate filename
        machine_code = (equipment.code or equipment.guid).replace('/', '_').replace('#', '_')
        timestamp = datetime.utcnow().strftime('%Y-%m-%d_%H-%M-%S')
        filename = f"qr_code_{machine_code}_{timestamp}.png"
        
        return StreamingResponse(
            BytesIO(img_buffer.read()),
            media_type="image/png",
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )
    
    elif format == "pdf":
        # For PDF, we'll create a simple PDF with the QR code
        # This is a basic implementation - could be enhanced with reportlab
        raise HTTPException(status_code=501, detail="PDF format not yet implemented. Please use PNG format.")
    
    else:
        raise HTTPException(status_code=400, detail="Invalid format. Use 'png' or 'pdf'.")

# ========================================
# TASK ENDPOINTS
# ========================================

@app.get("/api/v1/tasks", response_model=List[Task])
def get_all_tasks(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    status: Optional[TaskStatus] = None,
    db: Session = Depends(get_db)
):
    """Get all tasks with optional filters"""
    if status:
        return TaskCRUD.get_by_status(db, status)
    else:
        return TaskCRUD.get_all(db, skip=skip, limit=limit)

@app.get("/api/v1/tasks/urgent", response_model=List[Task])
def get_urgent_tasks(db: Session = Depends(get_db)):
    """Get all urgent tasks that are pending or in progress"""
    return TaskCRUD.get_urgent_tasks(db)

@app.post("/api/v1/tasks", response_model=Task, status_code=status.HTTP_201_CREATED)
def create_task(task: TaskCreate, db: Session = Depends(get_db)):
    """Create new task"""
    # Verify equipment exists
    equipment = EquipmentCRUD.get_by_id(db, task.equipment_id)
    if not equipment:
        raise HTTPException(status_code=400, detail="Equipment not found")
    
    db_task = TaskCRUD.create(db, task)
    # Broadcast urgent task notification
    try:
        if getattr(db_task, 'is_urgent', False):
            payload = build_task_notification(
                event="task.urgent.created",
                task={
                    "id": db_task.id,
                    "title": db_task.title,
                    "equipment_name": db_task.equipment_name,
                    "priority": db_task.priority.value if hasattr(db_task.priority, 'value') else str(db_task.priority),
                    "status": db_task.status.value if hasattr(db_task.status, 'value') else str(db_task.status),
                    "is_urgent": db_task.is_urgent,
                    "scheduled_date": db_task.scheduled_date.isoformat() if db_task.scheduled_date else None,
                }
            )
            import anyio
            anyio.from_thread.run(manager.broadcast, payload)
    except Exception:
        # Non-blocking: never fail the API for notification errors
        pass
    return db_task

@app.put("/api/v1/tasks/{task_id}", response_model=Task)
def update_task(task_id: str, task_update: TaskUpdate, db: Session = Depends(get_db)):
    """Update task and broadcast notifications on urgent updates"""
    db_task = TaskCRUD.update(db, task_id, task_update)
    if not db_task:
        raise HTTPException(status_code=404, detail="Task not found")
    # Broadcast if urgent
    try:
        if getattr(db_task, 'is_urgent', False):
            payload = build_task_notification(
                event="task.urgent.updated",
                task={
                    "id": db_task.id,
                    "title": db_task.title,
                    "equipment_name": db_task.equipment_name,
                    "priority": db_task.priority.value if hasattr(db_task.priority, 'value') else str(db_task.priority),
                    "status": db_task.status.value if hasattr(db_task.status, 'value') else str(db_task.status),
                    "is_urgent": db_task.is_urgent,
                    "scheduled_date": db_task.scheduled_date.isoformat() if db_task.scheduled_date else None,
                }
            )
            import anyio
            anyio.from_thread.run(manager.broadcast, payload)
    except Exception:
        pass
    return db_task

# --- Time tracking endpoints ---
@app.post("/api/v1/tasks/{task_id}/start", response_model=Task)
def start_task(task_id: str, payload: TaskStartRequest, db: Session = Depends(get_db)):
    task = TaskCRUD.start(db, task_id, payload)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

@app.post("/api/v1/tasks/{task_id}/stop", response_model=Task)
def stop_task(task_id: str, payload: TaskStopRequest, db: Session = Depends(get_db)):
    task = TaskCRUD.stop(db, task_id, payload)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

# --- Performers ---
@app.post("/api/v1/tasks/{task_id}/performers")
def add_task_performer(task_id: str, performer: TaskPerformerCreate, db: Session = Depends(get_db)):
    rec = TaskCRUD.add_performer(db, task_id, performer)
    if not rec:
        raise HTTPException(status_code=404, detail="Task not found")
    return {"id": rec.id, "employee_id": rec.employee_id, "role_in_task": rec.role_in_task}

@app.delete("/api/v1/tasks/{task_id}/performers/{performer_id}")
def remove_task_performer(task_id: str, performer_id: str, db: Session = Depends(get_db)):
    ok = TaskCRUD.remove_performer(db, task_id, performer_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Performer not found")
    return {"success": True}

@app.get("/api/v1/tasks/{task_id}/time-logs")
def list_task_time_logs(task_id: str, db: Session = Depends(get_db)):
    logs = TaskCRUD.list_time_logs(db, task_id)
    return [
        {
            "id": l.id,
            "task_id": l.task_id,
            "performer_id": l.performer_id,
            "started_at": l.started_at,
            "stopped_at": l.stopped_at,
            "duration_min": l.duration_min,
            "note": l.note,
        }
        for l in logs
    ]

@app.get("/api/v1/tasks/{task_id}/performers")
def list_task_performers(task_id: str, db: Session = Depends(get_db)):
    rows = TaskCRUD.list_performers(db, task_id)
    return [
        {
            "id": r.id,
            "employee_id": r.employee_id,
            "role_in_task": r.role_in_task,
        }
        for r in rows
    ]

# --- Materials ---
@app.post("/api/v1/tasks/{task_id}/materials")
def add_task_material(task_id: str, payload: TaskMaterialUsedCreate, db: Session = Depends(get_db)):
    rec = TaskCRUD.add_material(db, task_id, payload)
    if not rec:
        raise HTTPException(status_code=404, detail="Task not found")
    return {
        "id": rec.id,
        "inventory_item_id": rec.inventory_item_id,
        "material_name": rec.material_name,
        "quantity": rec.quantity,
        "unit_cost": rec.unit_cost,
        "total_cost": rec.total_cost,
    }

@app.delete("/api/v1/tasks/{task_id}/materials/{material_id}")
def remove_task_material(task_id: str, material_id: str, db: Session = Depends(get_db)):
    ok = TaskCRUD.remove_material(db, task_id, material_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Material not found")
    return {"success": True}

# --- Attachments ---
@app.post("/api/v1/tasks/{task_id}/attachments")
def add_task_attachment(task_id: str, payload: TaskAttachmentCreate, db: Session = Depends(get_db)):
    rec = TaskCRUD.add_attachment(db, task_id, payload)
    if not rec:
        raise HTTPException(status_code=404, detail="Task not found")
    return {
        "id": rec.id,
        "url": rec.url,
        "filename": rec.filename,
        "content_type": rec.content_type,
        "uploaded_by": rec.uploaded_by,
    }

@app.delete("/api/v1/tasks/{task_id}/attachments/{attachment_id}")
def remove_task_attachment(task_id: str, attachment_id: str, db: Session = Depends(get_db)):
    ok = TaskCRUD.remove_attachment(db, task_id, attachment_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Attachment not found")
    return {"success": True}

@app.get("/api/v1/tasks/{task_id}/materials")
def list_task_materials(task_id: str, db: Session = Depends(get_db)):
    rows = TaskCRUD.list_materials(db, task_id)
    return [
        {
            "id": r.id,
            "inventory_item_id": r.inventory_item_id,
            "material_name": r.material_name,
            "quantity": r.quantity,
            "unit_cost": r.unit_cost,
            "total_cost": r.total_cost,
        }
        for r in rows
    ]

@app.get("/api/v1/tasks/{task_id}/attachments")
def list_task_attachments(task_id: str, db: Session = Depends(get_db)):
    rows = TaskCRUD.list_attachments(db, task_id)
    return [
        {
            "id": r.id,
            "url": r.url,
            "filename": r.filename,
            "content_type": r.content_type,
            "uploaded_by": r.uploaded_by,
            "uploaded_at": r.uploaded_at,
        }
        for r in rows
    ]

# ========================================
# EMPLOYEE ENDPOINTS
# ========================================

@app.get("/api/v1/employees", response_model=List[Employee])
def get_all_employees(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db)
):
    """Get all employees"""
    return EmployeeCRUD.get_all(db, skip=skip, limit=limit)

@app.post("/api/v1/employees", response_model=Employee, status_code=status.HTTP_201_CREATED)
def create_employee(employee: EmployeeCreate, db: Session = Depends(get_db)):
    """Create new employee"""
    # Check if username already exists
    existing = EmployeeCRUD.get_by_username(db, employee.username)
    if existing:
        raise HTTPException(status_code=400, detail="Username already exists")
    
    return EmployeeCRUD.create(db, employee)

# ========================================
# INVENTORY ENDPOINTS
# ========================================

@app.get("/api/v1/inventory", response_model=List[InventoryItem])
def get_all_inventory(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    db: Session = Depends(get_db)
):
    """Get all inventory items"""
    return InventoryCRUD.get_all(db, skip=skip, limit=limit)

# ========================================
# ANALYTICS ENDPOINTS
# ========================================

@app.get("/api/v1/analytics/kpis")
def get_kpi_metrics(
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    db: Session = Depends(get_db)
):
    """Get KPI metrics for dashboard"""
    if not start_date:
        start_date = date.today() - timedelta(days=30)
    if not end_date:
        end_date = date.today()
    
    # Get task status summary
    task_summary = AnalyticsCRUD.get_task_status_summary(db, start_date, end_date)
    
    # Get equipment downtime stats
    downtime_stats = AnalyticsCRUD.get_equipment_downtime_stats(db, start_date, end_date)
    
    # Get maintenance costs
    costs = AnalyticsCRUD.get_maintenance_costs(db, start_date, end_date)
    
    # Calculate KPIs
    total_tasks = sum(task_summary.values())
    completed_tasks = task_summary.get('completed', 0)
    completion_rate = (completed_tasks / total_tasks * 100) if total_tasks > 0 else 0
    
    total_downtime = sum(stat['total_downtime_minutes'] for stat in downtime_stats)
    
    return {
        "period": {
            "start_date": start_date,
            "end_date": end_date
        },
        "task_metrics": {
            "total_tasks": total_tasks,
            "completed_tasks": completed_tasks,
            "completion_rate": completion_rate,
            "task_status_breakdown": task_summary
        },
        "downtime_metrics": {
            "total_downtime_minutes": total_downtime,
            "total_downtime_hours": total_downtime / 60,
            "equipment_downtime": downtime_stats
        },
        "cost_metrics": costs,
        "calculated_at": datetime.utcnow()
    }

# ========================================
# LOCATION ENDPOINTS (Tree + CRUD Minimal)
# ========================================

@app.get("/api/v1/locations/tree")
def get_locations_tree(db: Session = Depends(get_db)):
    return LocationCRUD.get_tree(db)

@app.get("/api/v1/locations")
def list_locations(db: Session = Depends(get_db)):
    locs = LocationCRUD.list_all(db)
    return [
        {
            "code": l.code,
            "nom": l.nom,
            "type": l.type,
            "parent_code": l.parent_code,
            "path": l.path,
        }
        for l in locs
    ]

@app.post("/api/v1/locations")
def create_location(payload: LocationCreate, db: Session = Depends(get_db)):
    loc = LocationCRUD.create(db, payload)
    return {
        "code": loc.code,
        "nom": loc.nom,
        "type": loc.type,
        "parent_code": loc.parent_code,
        "path": loc.path,
    }

@app.put("/api/v1/locations/{code}")
def update_location(code: str, payload: LocationUpdate, db: Session = Depends(get_db)):
    loc = LocationCRUD.update(db, code, payload)
    if not loc:
        raise HTTPException(status_code=404, detail="Location not found")
    return {
        "code": loc.code,
        "nom": loc.nom,
        "type": loc.type,
        "parent_code": loc.parent_code,
        "path": loc.path,
    }

# ========================================
# LEGACY ENDPOINTS (Backward Compatibility)
# ========================================

# Load mock equipment data from JSON file
def load_mock_data():
    try:
        with open("../data/mock_data.json", "r", encoding="utf-8") as file:
            return json.load(file)
    except FileNotFoundError:
        return []

equipements_data = load_mock_data()

@app.get("/api/v1/equipements")
def get_all_equipements():
    """Legacy endpoint - Get all equipments from JSON file"""
    return equipements_data

@app.get("/api/v1/equipements/{guid}")
def get_equipement_by_guid(guid: str):
    """Legacy endpoint - Get equipment by GUID from JSON file"""
    for equipement in equipements_data:
        if equipement["guid"] == guid:
            return equipement
    raise HTTPException(status_code=404, detail="Équipement non trouvé")
    
@app.get("/api/v1/anomalies/by-guid/{guid}")
def get_anomalies_for_equipment(guid: str):
    """Legacy endpoint - Get possible anomalies for equipment"""
    equipement = get_equipement_by_guid(guid)
    return equipement.get("anomalies_possibles", [])

@app.post("/api/v1/demandes-intervention", response_model=APIResponse)
def create_demande_intervention(demande: DemandeIntervention, db: Session = Depends(get_db)):
    """Legacy endpoint - Create intervention request"""
    print("🎉 Nouvelle Demande d\'Intervention reçue !")
    print(f"  Équipement: {demande.nom_equipement} (GUID: {demande.guid})")
    print(f"  Anomalie: {demande.anomalie_selectionnee}")
    print(f"  Description: {demande.description_supplementaire}")
    
    # Save to database
    db_demande = DemandeInterventionCRUD.create(db, demande)
    
    return APIResponse(
        success=True,
        message="Demande d\'intervention reçue et traitée.",
        data={
            "id": db_demande.id,
            "status": db_demande.status,
            "created_at": db_demande.created_at
        }
    )

@app.get("/api/v1/requests/mine")
def list_my_requests(db: Session = Depends(get_db)):
    """Legacy endpoint - Get all intervention requests"""
    return DemandeInterventionCRUD.get_all(db)

@app.delete("/api/v1/demandes-intervention/{request_id}")
def delete_intervention_request(request_id: str, db: Session = Depends(get_db)):
    """Delete intervention request"""
    success = DemandeInterventionCRUD.delete(db, request_id)
    if not success:
        raise HTTPException(status_code=404, detail="Demande d'intervention introuvable")
    
    return APIResponse(
        success=True,
        message="Demande d'intervention supprimée avec succès.",
        data={"id": request_id}
    )

# New minimal intervention requests (functional)
@app.post("/api/v1/requests", response_model=InterventionRequest)
def submit_intervention_request(
    payload: InterventionRequestCreate,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user_optional)
):
    # Validate that the targeted equipment exists before accepting the request
    from database import EquipmentDB
    equipment = None
    
    # Return a list of all equipment with their anomalies
    all_equipment = db.query(EquipmentDB).all()
    equipment_list = [
        {
            "id": eq.id,
            "guid": eq.guid,
            "nom_equipement": eq.nom_equipement,
            "anomalies_possibles": eq.anomalies_possibles or []
        }
        for eq in all_equipment
    ]
    
    if payload.equipment_reference:
        equipment = db.query(EquipmentDB).filter(EquipmentDB.guid == payload.equipment_reference).first()
    if equipment is None:
        equipment = db.query(EquipmentDB).filter(EquipmentDB.nom_equipement == payload.equipment_name).first()
    if equipment is None:
        # Get available equipment names for better error message
        available_names = [eq.nom_equipement for eq in all_equipment if eq.nom_equipement]
        raise HTTPException(
            status_code=400,
            detail={
                "message": f"Equipment \'{payload.equipment_name}\' not found. Please use the equipment search to select valid equipment.",
                "available_equipment": equipment_list,
                "suggestion": "Use the equipment search feature to find and select equipment before submitting."
            }
        )

    rec = InterventionRequestCRUD.create(
        db,
        request_data=payload,
        equipment_id=equipment.id,
        location_code=equipment.location_code,
        sender_user_id=(current_user.id if current_user else None)
    )
    return rec

@app.get("/api/v1/requests", response_model=List[InterventionRequest])
def list_intervention_requests(db: Session = Depends(get_db), current_user = Depends(require_supervisor_or_admin)):
    return InterventionRequestCRUD.list_all(db)

# Confirm an intervention request -> create a work card (task)
@app.post("/api/v1/requests/{req_id}/confirm")
def confirm_intervention_request(
    req_id: str,
    payload: ConfirmInterventionRequest,
    db: Session = Depends(get_db),
    current_user = Depends(require_supervisor_or_admin)
):
    # Support new functional requests first, then legacy DIs for backward compatibility
    from database import EquipmentDB, DemandeInterventionDB, InterventionRequestDB

    req = db.query(InterventionRequestDB).filter(InterventionRequestDB.id == req_id).first()
    is_legacy = False
    if not req:
        req = db.query(DemandeInterventionDB).filter(DemandeInterventionDB.id == req_id).first()
        if not req:
            raise HTTPException(status_code=404, detail="Demande d\'intervention introuvable")
        is_legacy = True

    # Idempotency for new model
    if not is_legacy and req.status == RequestStatus.CONFIRMED and req.created_task_id:
        return APIResponse(success=True, message="Déjà confirmée", data={"task_id": req.created_task_id})

    # Resolve equipment
    equipment = None
    if not is_legacy:
        if req.equipment_id:
            equipment = db.query(EquipmentDB).filter(EquipmentDB.id == req.equipment_id).first()
        if not equipment and getattr(req, 'equipment_reference', None):
            equipment = db.query(EquipmentDB).filter(EquipmentDB.guid == req.equipment_reference).first()
        if not equipment:
            equipment = db.query(EquipmentDB).filter(EquipmentDB.nom_equipement == req.equipment_name).first()
        if not equipment:
            equipment = db.query(EquipmentDB).filter(EquipmentDB.nom_equipement.contains(req.equipment_name)).first()
    else:
        equipment = db.query(EquipmentDB).filter(EquipmentDB.guid == req.guid).first()
        if not equipment:
            equipment = db.query(EquipmentDB).filter(EquipmentDB.nom_equipement == req.nom_equipement).first()
        if not equipment:
            equipment = db.query(EquipmentDB).filter(EquipmentDB.nom_equipement.contains(req.nom_equipement)).first()
    if not equipment:
        raise HTTPException(status_code=400, detail="Équipement ciblé introuvable")

    # Build task payload
    title = (f"REQ: {req.symptoms}" if not is_legacy else f"DI: {req.anomalie_selectionnee}")
    description = (
        getattr(req, 'description', None)
        or getattr(req, 'description_supplementaire', None)
        or title
    )
    task_payload = TaskCreate(
        title=title,
        description=description,
        status=TaskStatus.UPCOMING,
        priority=payload.priority,
        type=(TaskType.URGENT if bool(payload.is_urgent) else TaskType.ONE_OFF),
        assignee_id=payload.technician_id,
        equipment_id=equipment.id,
        location=equipment.location_code,
        scheduled_date=(payload.scheduled_date or datetime.utcnow()),
        estimated_duration=payload.estimated_duration or 60,
        is_urgent=bool(payload.is_urgent),
        is_recurring=False,
        recurrence_interval_days=None,
        work_instructions=payload.work_instructions or "",
        safety_requirements=[],
        required_skills=[],
        required_tools=[],
        completion_notes="",
        materials_used=[],
        attachments=[]
    )
    created = TaskCRUD.create(db, task_payload)
    TaskCRUD.add_performer(db, created.id, TaskPerformerCreate(employee_id=payload.technician_id, role_in_task="assignee"))

    # Update linked request status
    if not is_legacy:
        req.status = RequestStatus.CONFIRMED
        req.confirmed_by = getattr(current_user, 'id', None)
        req.confirmed_at = datetime.utcnow()
        req.created_task_id = created.id
    else:
        req.status = "confirmed"
        req.priority = payload.priority.value if hasattr(payload.priority, 'value') else str(payload.priority)
        req.assigned_to = payload.technician_id
        req.created_task_id = created.id
    db.commit()

    # Notify on urgent
    try:
        if getattr(created, 'is_urgent', False):
            payload_msg = build_task_notification(
                event="task.urgent.created",
                task={
                    "id": created.id,
                    "title": created.title,
                    "equipment_name": created.equipment_name,
                    "priority": created.priority.value if hasattr(created.priority, 'value') else str(created.priority),
                    "status": created.status.value if hasattr(created.status, 'value') else str(created.status),
                    "is_urgent": created.is_urgent,
                    "scheduled_date": created.scheduled_date.isoformat() if created.scheduled_date else None,
                }
            )
            import anyio
            anyio.from_thread.run(manager.broadcast, payload_msg)
    except Exception:
        pass

    return APIResponse(success=True, message="Intervention confirmée, ordre de travail créé", data={"task_id": created.id,
        "task": {
            "id": created.id,
            "title": created.title,
            "equipment_name": created.equipment_name,
            "priority": created.priority.value if hasattr(created.priority, 'value') else str(created.priority),
            "status": created.status.value if hasattr(created.status, 'value') else str(created.status),
            "is_urgent": created.is_urgent,
            "scheduled_date": created.scheduled_date.isoformat() if created.scheduled_date else None,
        }
    })

@app.post("/api/v1/media/upload")
async def upload_media(file: UploadFile = File(...)):
    """Legacy endpoint - Upload media file (mock implementation)"""
    print(f"📷 Media upload received: {file.filename} ({file.content_type})")
    
    # Mock: we do not persist file, just return a fake URL
    mock_url = f"https://api.example.com/media/{uuid4()}-{file.filename}"
    
    return {"url": mock_url}

# ========================================
# AUTHENTICATION ENDPOINTS
# ========================================

@app.post("/api/v1/auth/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register_user(user_data: UserCreate, db: Session = Depends(get_db)):
    """Register a new user"""
    try:
        db_user = AuthManager.create_user(
            db=db,
            username=user_data.username,
            email=user_data.email,
            password=user_data.password,
            full_name=user_data.full_name,
            role=user_data.role
        )
        return UserResponse.from_orm(db_user)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create user: {str(e)}"
        )

@app.post("/api/v1/auth/login", response_model=LoginResponse)
def login_user(login_data: LoginRequest, db: Session = Depends(get_db)):
    """Authenticate user and return JWT tokens"""
    # Authenticate user
    user = AuthManager.authenticate_user(db, login_data.username, login_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Inactive user"
        )
    
    # Create tokens
    access_token = AuthManager.create_access_token(data={"sub": user.username})
    refresh_token = AuthManager.create_refresh_token(data={"sub": user.username})
    
    # Update last login
    user.last_login = datetime.utcnow()
    db.commit()
    
    return LoginResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        expires_in=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user=UserResponse.from_orm(user)
    )

@app.post("/api/v1/auth/refresh", response_model=TokenRefreshResponse)
def refresh_token(refresh_data: TokenRefreshRequest, db: Session = Depends(get_db)):
    """Refresh access token using refresh token"""
    try:
        # Verify refresh token
        payload = AuthManager.verify_token(refresh_data.refresh_token, token_type="refresh")
        username = payload.get("sub")
        
        if username is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid refresh token"
            )
        
        # Check if user exists and is active
        user = AuthManager.get_user_by_username(db, username)
        if not user or not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User not found or inactive"
            )
        
        # Create new access token
        access_token = AuthManager.create_access_token(data={"sub": user.username})
        
        return TokenRefreshResponse(
            access_token=access_token,
            expires_in=ACCESS_TOKEN_EXPIRE_MINUTES * 60
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token"
        )

@app.get("/api/v1/auth/me", response_model=UserProfile)
def get_current_user_profile(current_user = Depends(get_current_active_user)):
    """Get current user profile"""
    from database import UserDB
    return UserProfile.from_orm(current_user)

@app.put("/api/v1/auth/me", response_model=UserResponse)
def update_current_user_profile(
    user_update: UserUpdate,
    current_user = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Update current user profile"""
    # Update user fields
    for field, value in user_update.dict(exclude_unset=True).items():
        if hasattr(current_user, field):
            setattr(current_user, field, value)
    
    current_user.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(current_user)
    
    return UserResponse.from_orm(current_user)

@app.post("/api/v1/auth/change-password")
def change_password(
    password_data: ChangePasswordRequest,
    current_user = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Change user password"""
    # Verify current password
    if not AuthManager.verify_password(password_data.current_password, current_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Incorrect current password"
        )
    
    # Update password
    current_user.hashed_password = AuthManager.get_password_hash(password_data.new_password)
    current_user.password_changed_at = datetime.utcnow()
    current_user.updated_at = datetime.utcnow()
    
    db.commit()
    
    return {"message": "Password changed successfully"}

@app.post("/api/v1/auth/logout")
def logout_user(current_user = Depends(get_current_active_user)):
    """Logout user (client should discard tokens)"""
    return {"message": "Logged out successfully"}

# Admin-only user management endpoints
@app.get("/api/v1/users", response_model=List[UserResponse])
def get_all_users(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    admin_user = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Get all users (admin only)"""
    from database import UserDB
    users = db.query(UserDB).offset(skip).limit(limit).all()
    return [UserResponse.from_orm(user) for user in users]

@app.get("/api/v1/users/{user_id}", response_model=UserResponse)
def get_user_by_id(
    user_id: str,
    admin_user = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Get user by ID (admin only)"""
    from database import UserDB
    user = db.query(UserDB).filter(UserDB.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    return UserResponse.from_orm(user)

@app.put("/api/v1/users/{user_id}", response_model=UserResponse)
def update_user(
    user_id: str,
    user_update: UserUpdate,
    admin_user = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Update user (admin only)"""
    from database import UserDB
    user = db.query(UserDB).filter(UserDB.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Update user fields
    for field, value in user_update.dict(exclude_unset=True).items():
        if hasattr(user, field):
            setattr(user, field, value)
    
    user.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(user)
    
    return UserResponse.from_orm(user)

@app.delete("/api/v1/users/{user_id}")
def delete_user(
    user_id: str,
    admin_user = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Delete user (admin only)"""
    from database import UserDB
    user = db.query(UserDB).filter(UserDB.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Don't allow admin to delete themselves
    if user.id == admin_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete your own account"
        )
    
    db.delete(user)
    db.commit()
    
    return {"message": "User deleted successfully"}

# ========================================
# TEST ENDPOINTS
# ========================================
from database import TestTable
from pydantic import BaseModel

class TestData(BaseModel):
    name: str

@app.post("/api/v1/test-create")
def test_create(data: TestData, db: Session = Depends(get_db)):
    test_record = TestTable(name=data.name)
    db.add(test_record)
    db.commit()
    db.refresh(test_record)
    return test_record

@app.get("/api/v1/test-read")
def test_read(db: Session = Depends(get_db)):
    return db.query(TestTable).all()

if __name__ == "__main__":
    import uvicorn
    import os
    
    print("🚀 Starting GMAO Platform API...")
    
    # Check if we're in development mode
    is_development = os.getenv("GMAO_ENV", "production") == "development"
    
    if is_development:
        print("🔧 Running in DEVELOPMENT mode with auto-reload")
        uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
    else:
        print("🏭 Running in PRODUCTION mode")
        uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=False)