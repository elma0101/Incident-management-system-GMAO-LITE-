# Work Order Management Mock Data Guide

This guide explains how to use the comprehensive mock data for testing all work order management features.

## 📁 Files Overview

### `workOrderMockData.ts`
Contains all mock data including:
- **4 Work Orders** in different states (assigned, in-progress, completed, paused)
- **4 Technicians** with different skill sets and availability
- **Time Sessions** with active and completed sessions
- **Material Consumption** records with inventory integration
- **Digital Signatures** for work completion verification
- **Performance Metrics** for technician monitoring
- **Inventory Items** for material selection testing
- **Notifications** for real-time updates

### `workOrderTestUtils.ts`
Provides testing utilities including:
- **Test Scenarios** for different workflows
- **Mock API Responses** for backend simulation
- **Data Generators** for creating test data
- **Validation Helpers** for form validation testing
- **WorkOrderTestState** class for state management testing

### `WorkOrderTestDemo.tsx`
A comprehensive demo component showcasing:
- Work order overview with interactive table
- Time tracking with active sessions
- Material consumption with inventory levels
- Digital signature verification
- Performance analytics dashboard
- Test scenario runners

## 🚀 Quick Start

### 1. Import Mock Data
```typescript
import mockData from '../data/workOrderMockData';
import { testScenarios, WorkOrderTestState } from '../utils/workOrderTestUtils';

// Access specific data
const workOrders = mockData.workOrders;
const technicians = mockData.technicians;
const activeSessions = mockData.timeSessions.filter(s => s.isActive);
```

### 2. Use Test Scenarios
```typescript
// Test work order assignment
const assignmentScenario = testScenarios.newWorkOrderAssignment;
console.log('Available technicians:', assignmentScenario.availableTechnicians);

// Test active work
const activeWorkScenario = testScenarios.activeWork;
console.log('Current work order:', activeWorkScenario.workOrder);
```

### 3. Simulate API Responses
```typescript
import { mockApiResponses } from '../utils/workOrderTestUtils';

// Simulate work order assignment
const response = mockApiResponses.assignWorkOrder({
  title: 'Test Work Order',
  technicianId: 'tech-001',
  priority: 'high'
});
```

## 📊 Test Data Breakdown

### Work Orders (4 total)
1. **WO-001**: ✅ Completed electrical panel upgrade
   - Status: COMPLETED
   - Technician: John Adams
   - Duration: 6.75 hours (faster than estimated)
   - Has signatures and material consumption

2. **WO-002**: 🔄 In-progress HVAC repair
   - Status: IN_PROGRESS
   - Technician: Sarah Johnson
   - Has active time session
   - Notes about ongoing investigation

3. **WO-003**: 📋 Assigned elevator maintenance
   - Status: ASSIGNED
   - Technician: Lisa Rodriguez
   - Preventive maintenance task
   - Ready to start

4. **WO-004**: ⏸️ Paused plumbing repair
   - Status: PAUSED
   - Technician: John Adams
   - Waiting for parts delivery
   - Has partial time tracking

### Technicians (4 total)
- **John Adams**: Experienced, currently has 3 active tasks
- **Sarah Johnson**: Senior technician, high efficiency (88%)
- **Mike Chen**: Overloaded (5/5 tasks), specializes in HVAC
- **Lisa Rodriguez**: Available, skilled in electrical and controls

### Time Sessions
- **Active Session**: Sarah Johnson working on HVAC repair (2 hours so far)
- **Completed Sessions**: Multiple sessions for completed work orders
- **Paused Session**: John Adams paused for parts delivery

### Materials & Inventory
- **Electrical**: Cables, wire nuts, electrical tape
- **HVAC**: Filters, refrigerant
- **Stock Levels**: Some items at low stock for testing warnings
- **Consumption Records**: Detailed usage with costs

## 🧪 Testing Scenarios

### 1. Work Order Assignment
```typescript
const scenario = testScenarios.newWorkOrderAssignment;
// Test with available vs overloaded technicians
// Test workload warnings
// Test skill matching
```

### 2. Time Tracking
```typescript
const scenario = testScenarios.activeWork;
// Test start/pause/resume/stop functionality
// Test session persistence
// Test duration calculations
```

### 3. Material Consumption
```typescript
const scenario = testScenarios.materialConsumption;
// Test material selection from inventory
// Test quantity validation
// Test inventory updates
// Test low stock warnings
```

### 4. Work Completion
```typescript
const scenario = testScenarios.workCompletion;
// Test signature capture
// Test completion validation
// Test performance calculations
```

## 🎯 Component Testing

### TimeTracker Component
```typescript
// Test with active session
const activeSession = mockData.timeSessions.find(s => s.isActive);

// Test with completed session
const completedSession = mockData.timeSessions.find(s => !s.isActive);
```

### MaterialConsumption Component
```typescript
// Test with available materials
const availableMaterials = mockData.inventoryItems.filter(item => 
  item.currentStock > item.minStock
);

// Test with low stock materials
const lowStockMaterials = mockData.inventoryItems.filter(item => 
  item.currentStock <= item.minStock
);
```

### DigitalSignature Component
```typescript
// Test different signature types
const technicianSignature = mockData.digitalSignatures.find(s => 
  s.signatureType === 'technician_completion'
);
const supervisorSignature = mockData.digitalSignatures.find(s => 
  s.signatureType === 'supervisor_approval'
);
```

## 📈 Performance Testing

### Technician Performance
```typescript
const topPerformer = mockData.technicianPerformance.find(p => 
  p.efficiency > 110
); // Sarah Johnson

const needsImprovement = mockData.technicianPerformance.find(p => 
  p.reworkCount > 0
); // John Adams
```

### Work Order Metrics
```typescript
// Calculate completion rates
const completedOrders = mockData.workOrders.filter(wo => 
  wo.status === 'completed'
).length;

const totalOrders = mockData.workOrders.length;
const completionRate = (completedOrders / totalOrders) * 100;
```

## 🔧 State Management Testing

### Using WorkOrderTestState
```typescript
const testState = new WorkOrderTestState();

// Add new work order
const newWorkOrder = generateTestWorkOrder({
  title: 'Test Emergency Repair',
  priority: Priority.URGENT
});
testState.addWorkOrder(newWorkOrder);

// Start time session
const session = testState.startTimeSession('wo-test-123', 'tech-001');

// Update work order status
testState.updateWorkOrderStatus('wo-test-123', WorkOrderStatus.IN_PROGRESS);

// Reset to original state
testState.reset();
```

## 🎨 UI Testing with Demo Component

Add the demo component to your app:

```typescript
import WorkOrderTestDemo from './components/workorder/WorkOrderTestDemo';

// In your app or test page
<WorkOrderTestDemo />
```

The demo provides:
- **Interactive work order table** with selection
- **Real-time time tracking** simulation
- **Material inventory** with stock levels
- **Signature verification** display
- **Performance dashboards** with metrics
- **Test scenario runners** for automated testing

## 📝 Validation Testing

### Form Validation
```typescript
import { validateWorkOrderData, validateTimeSession } from '../utils/workOrderTestUtils';

// Test work order validation
const errors = validateWorkOrderData(testWorkOrder);
console.log('Validation errors:', errors);

// Test time session validation
const sessionErrors = validateTimeSession(testSession);
console.log('Session errors:', sessionErrors);
```

### Business Logic Testing
```typescript
import { calculateEfficiency, calculateCompletionRate } from '../utils/workOrderTestUtils';

// Test efficiency calculation
const efficiency = calculateEfficiency(480, 405); // 119% (faster than estimated)

// Test completion rate
const completionRate = calculateCompletionRate(13, 15); // 87%
```

## 🚨 Error Scenarios

The mock data includes scenarios for testing error handling:

- **Overloaded technicians** (Mike Chen at 5/5 capacity)
- **Low stock materials** (some items at minimum levels)
- **Overdue work orders** (WO-004 past due date)
- **Paused work sessions** (waiting for parts)
- **Network simulation** (mock API responses with delays)

## 📱 Mobile Testing

The mock data works perfectly for mobile testing:
- **Touch-friendly** signature capture simulation
- **Camera integration** for photo attachments
- **Offline scenarios** with sync simulation
- **Geolocation** data for field work verification

This comprehensive mock data setup ensures you can test every aspect of the work order management system thoroughly before connecting to real backend services!