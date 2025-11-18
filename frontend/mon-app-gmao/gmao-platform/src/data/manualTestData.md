# Manual Test Data for Work Order Management

## 🔧 Work Order Assignment Test Data

### Test Case 1: Urgent Electrical Repair
```
Title: Emergency Electrical Panel Repair
Description: Tableau Général Basse Tension showing sparks and burning smell. Immediate attention required.
Equipment: Tableau Général Basse Tension TGBT-01
Location: Local Électrique Principal
Technician: John Adams
Priority: Urgent
Estimated Duration: 4 hours
Due Date: Today + 6 hours
Instructions: 1. Turn off main power 2. Inspect panel for damage 3. Replace faulty breakers 4. Test all circuits
Required Materials: Electrical cables, Circuit breakers, Wire nuts
```

### Test Case 2: Routine HVAC Maintenance
```
Title: Monthly HVAC System Maintenance
Description: Scheduled preventive maintenance for central air treatment unit showing filter clogging
Equipment: Centrale de Traitement d'Air CTA-NORD-01
Location: Local Technique Nord
Technician: Sarah Johnson
Priority: Standard
Estimated Duration: 2 hours
Due Date: Tomorrow
Instructions: 1. Replace air filters 2. Check refrigerant levels 3. Clean condenser coils 4. Test thermostat
Required Materials: HVAC filters, Refrigerant R-410A, Cleaning supplies
```

### Test Case 3: Industrial Equipment Emergency
```
Title: CNC Machine Spindle Overheating
Description: Fraiseuse CNC showing spindle overheating alarm. Production line stopped.
Equipment: Fraiseuse CNC HAAS VF-4SS
Location: Atelier Production Zone A
Technician: Mike Chen
Priority: High
Estimated Duration: 3 hours
Due Date: Today + 4 hours
Instructions: 1. Check spindle cooling system 2. Inspect lubrication 3. Replace worn components 4. Test operation
Required Materials: Spindle oil, Cooling fluid, Replacement bearings
```

### Test Case 4: Generator Maintenance
```
Title: Diesel Generator Preventive Maintenance
Description: Monthly maintenance for backup generator including oil change and battery check
Equipment: Groupe Électrogène Diesel 250kVA
Location: Local Groupe Électrogène
Technician: Lisa Rodriguez
Priority: Standard
Estimated Duration: 2.5 hours
Due Date: Next week
Instructions: 1. Check oil level and quality 2. Test battery voltage 3. Inspect fuel system 4. Run load test
Required Materials: Engine oil, Oil filter, Battery terminals cleaner
```

### Test Case 5: Boiler Emergency
```
Title: Gas Boiler Ignition Failure
Description: Chaudière Gaz showing ignition failure alarm. Heating system down.
Equipment: Chaudière Gaz Condensation 500kW
Location: Chaufferie Principale
Technician: Sarah Johnson
Priority: Urgent
Estimated Duration: 4 hours
Due Date: Today + 2 hours
Instructions: 1. Check gas pressure 2. Inspect ignition system 3. Test safety controls 4. Verify exhaust system
Required Materials: Ignition electrodes, Gas valve seals, Thermocouple
```

## ⏱️ Time Tracking Test Data

### Starting Work Session
```
Work Order: Emergency Electrical Panel Repair
Technician: John Adams
Start Time: Current time
Notes: Beginning inspection of Tableau Général Basse Tension TGBT-01
```

### Pausing Work Session
```
Pause Reason: Waiting for replacement parts delivery
Pause Time: After 1.5 hours of work
Notes: Identified faulty circuit breaker, ordered replacement from electrical supplier
```

### Resuming Work Session
```
Resume Time: 30 minutes after pause
Notes: Parts arrived, continuing with breaker replacement and testing
```

### Completing Work Session
```
End Time: After 3.5 total hours
Completion Notes: Electrical panel repaired successfully, all circuits tested and operational. No more sparks detected.
```

## 📦 Material Consumption Test Data

### Electrical Materials (for TGBT-01 Repair)
```
Material 1:
- Name: Electrical Cable 12AWG
- Quantity Used: 25 feet
- Unit Cost: $1.35 per foot
- Warehouse: Main Warehouse
- Notes: Used for TGBT panel rewiring

Material 2:
- Name: Circuit Breaker 20A
- Quantity Used: 2 pieces
- Unit Cost: $15.99 each
- Warehouse: Main Warehouse
- Notes: Replaced faulty breakers in TGBT-01

Material 3:
- Name: Wire Nuts (Pack of 10)
- Quantity Used: 1 pack
- Unit Cost: $8.99
- Warehouse: Main Warehouse
- Notes: For wire connections in electrical panel
```

### HVAC Materials (for CTA-NORD-01 Maintenance)
```
Material 1:
- Name: HVAC Filter 20x25x1
- Quantity Used: 4 pieces
- Unit Cost: $12.99 each
- Warehouse: Main Warehouse
- Notes: Monthly filter replacement for CTA-NORD-01

Material 2:
- Name: Refrigerant R-410A
- Quantity Used: 1.5 lbs
- Unit Cost: $45.00 per lb
- Warehouse: Hazmat Storage
- Notes: System recharge for air treatment unit
```

### Industrial Equipment Materials (for CNC Machine)
```
Material 1:
- Name: Spindle Bearing Set
- Quantity Used: 1 set
- Unit Cost: $245.00 per set
- Warehouse: Machine Parts Storage
- Notes: Replacement bearings for HAAS VF-4SS spindle

Material 2:
- Name: Cutting Fluid Concentrate
- Quantity Used: 5 liters
- Unit Cost: $18.50 per liter
- Warehouse: Fluids Storage
- Notes: Coolant system refill for CNC machine
```

## ✍️ Digital Signature Test Data

### Technician Completion Signature
```
Signer Name: John Adams
Signature Type: Technician Completion
Work Order: Emergency Electrical Panel Repair
Completion Statement: "I certify that all electrical work on TGBT-01 has been completed according to safety standards and building codes. All circuits have been tested and are operational."
```

### Supervisor Approval Signature
```
Signer Name: Sarah Johnson
Signature Type: Supervisor Approval
Work Order: Emergency Electrical Panel Repair
Approval Statement: "Work on TGBT-01 has been inspected and meets company quality standards. Approved for completion."
```

### Customer Acceptance Signature
```
Signer Name: Lisa Rodriguez
Signature Type: Customer Acceptance
Work Order: Emergency Electrical Panel Repair
Acceptance Statement: "Electrical panel work completed satisfactorily. System is functioning properly in Local Électrique Principal."
```

## 📝 Work Notes Test Data

### Observation Notes
```
Note Type: Observation
Content: "TGBT-01 shows signs of overheating in Local Électrique Principal. Scorch marks visible on breaker #3 and #7."
Timestamp: Work start + 15 minutes
```

### Issue Notes
```
Note Type: Issue
Content: "Circuit breaker #3 in TGBT-01 is completely burned out and needs immediate replacement. Safety hazard identified."
Timestamp: Work start + 30 minutes
```

### Solution Notes
```
Note Type: Solution
Content: "Replaced faulty circuit breaker in TGBT-01 and rewired affected circuits. Added additional ventilation around panel."
Timestamp: Work start + 3 hours
```

### General Notes
```
Note Type: General
Content: "Recommended monthly inspection of TGBT-01 to prevent similar overheating issues. Facility manager agreed to maintenance schedule."
Timestamp: Work completion
```

## 🚨 Error Scenario Test Data

### Overloaded Technician Assignment
```
Try to assign work to: Mike Chen
Expected Result: Warning message "Technician is at maximum capacity (5/5 tasks)"
Override Option: Manager can still assign with justification
Note: Mike Chen specializes in HVAC and Refrigeration systems
```

### Low Stock Material Consumption
```
Try to consume: HVAC Filter 20x25x1
Quantity: 10 pieces
Current Stock: 8 pieces
Expected Result: Warning "Insufficient stock. Only 8 pieces available."
```

### Invalid Time Entry
```
Try to enter:
Start Time: 2:00 PM
End Time: 1:00 PM (before start time)
Expected Result: Error "End time cannot be before start time"
```

### Missing Required Signature
```
Try to complete work order without:
- Technician signature
Expected Result: Error "Technician completion signature required"
```

## 📊 Performance Test Data

### High Efficiency Scenario
```
Work Order: Routine HVAC Maintenance
Estimated Duration: 2 hours (120 minutes)
Actual Duration: 1.5 hours (90 minutes)
Expected Efficiency: 133% (completed 33% faster)
Quality Rating: 5/5
```

### Low Efficiency Scenario
```
Work Order: Plumbing Emergency
Estimated Duration: 3 hours (180 minutes)
Actual Duration: 4.5 hours (270 minutes)
Expected Efficiency: 67% (took 50% longer)
Quality Rating: 4/5 (due to extended time)
```

### Material Accuracy Test
```
Estimated Materials:
- Electrical Cable: 30 feet
- Circuit Breakers: 2 pieces

Actual Materials Used:
- Electrical Cable: 25 feet
- Circuit Breakers: 2 pieces

Expected Accuracy: 92% (5 feet less cable used)
```

## 🔄 Workflow Test Scenarios

### Complete Work Order Lifecycle
1. **Assignment**: Use "Urgent Electrical Repair" data above (TGBT-01)
2. **Start Work**: Begin time tracking for John Adams
3. **Add Notes**: Use "Observation Notes" after 15 minutes
4. **Consume Materials**: Use electrical materials data (cables, breakers, wire nuts)
5. **Pause Work**: Use pause data after 1.5 hours (waiting for parts)
6. **Resume Work**: Continue after 30 minutes
7. **Complete Work**: End time tracking
8. **Add Completion Notes**: Use "Solution Notes"
9. **Capture Signatures**: John Adams → Sarah Johnson → Lisa Rodriguez
10. **Verify Completion**: Check all data is recorded for TGBT-01 repair

### Multi-Day Work Order
```
Day 1:
- Start: 9:00 AM
- Pause: 12:00 PM (Lunch)
- Resume: 1:00 PM
- End: 5:00 PM
- Total: 7 hours

Day 2:
- Start: 8:00 AM
- End: 12:00 PM
- Total: 4 hours

Combined Total: 11 hours
```

This test data covers all the work order management features and provides realistic scenarios for manual testing!