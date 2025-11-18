#!/usr/bin/env bash
set -euo pipefail

API=http://localhost:8000/api/v1
ADMIN_USER=admin
ADMIN_PASS=admin123

# 1) Login and capture access token
ACCESS_TOKEN=$(curl -s -X POST "$API/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"$ADMIN_USER\",\"password\":\"$ADMIN_PASS\"}" | jq -r .access_token)
AUTH="Authorization: Bearer $ACCESS_TOKEN"
echo "Got token: ${ACCESS_TOKEN:0:12}..."

# 2) Locations (Atlas Manufacturing → Buildings → Floors/Zones/Rooms)
post_loc(){ curl -s -X POST "$API/locations" -H "$AUTH" -H "Content-Type: application/json" -d "$1" | jq -r .code; }
echo "Creating locations..."
post_loc '{"code":"ATLS","nom":"Atlas Manufacturing Plant","type":"site"}' >/dev/null
post_loc '{"code":"BLD_A","nom":"Building A","type":"building","parent_code":"ATLS"}' >/dev/null
post_loc '{"code":"BLD_B","nom":"Building B","type":"building","parent_code":"ATLS"}' >/dev/null
post_loc '{"code":"F1_A","nom":"Floor 1","type":"floor","parent_code":"BLD_A"}' >/dev/null
post_loc '{"code":"F2_A","nom":"Floor 2","type":"floor","parent_code":"BLD_A"}' >/dev/null
post_loc '{"code":"UTIL_A","nom":"Utilities","type":"zone","parent_code":"F1_A"}' >/dev/null
post_loc '{"code":"PROD_A","nom":"Production Line 1","type":"zone","parent_code":"F1_A"}' >/dev/null
post_loc '{"code":"CHILL_RM_A","nom":"Chiller Room","type":"room","parent_code":"UTIL_A"}' >/dev/null
post_loc '{"code":"COMP_RM_A","nom":"Compressor Room","type":"room","parent_code":"UTIL_A"}' >/dev/null
post_loc '{"code":"WHS_A","nom":"Warehouse A","type":"warehouse","parent_code":"ATLS"}' >/dev/null
echo "Locations created."

# 3) Employees
mk_emp(){ curl -s -X POST "$API/employees" -H "$AUTH" -H "Content-Type: application/json" -d "$1"; }
echo "Creating employees..."
EMP_TECH_1=$(mk_emp '{"name":"John Doe","username":"jdoe","role":"technician","position":"HVAC Tech"}' | jq -r .id)
EMP_TECH_2=$(mk_emp '{"name":"Jane Smith","username":"jsmith","role":"technician","position":"Mechanical Tech"}' | jq -r .id)
EMP_MGR_1=$(mk_emp '{"name":"Mark Brown","username":"mbrown","role":"administrator","position":"Maintenance Manager"}' | jq -r .id)
EMP_TECH_3=$(mk_emp '{"name":"Sara Khan","username":"skhan","role":"technician","position":"Electrical Tech"}' | jq -r .id)
echo "Employees: $EMP_TECH_1 $EMP_TECH_2 $EMP_MGR_1 $EMP_TECH_3"

# 4) Inventory
mk_inv(){ curl -s -X POST "$API/inventory" -H "$AUTH" -H "Content-Type: application/json" -d "$1"; }
echo "Creating inventory..."
mk_inv '{"title":"SKF 6204 Bearing","code":"BRG-6204","type":"spare_parts","available_quantity":50,"warehouse":"WHS_A","unit_cost":8.5}'
mk_inv '{"title":"V-Belt A42","code":"BELT-A42","type":"consumables","available_quantity":30,"warehouse":"WHS_A","unit_cost":5.2}'
mk_inv '{"title":"Hydraulic Oil ISO 46 (20L)","code":"OIL-ISO46","type":"materials","available_quantity":20,"warehouse":"WHS_A","unit_cost":35}'
mk_inv '{"title":"Filter Cartridge 10um","code":"FLT-10UM","type":"consumables","available_quantity":40,"warehouse":"WHS_A","unit_cost":4.75}'
mk_inv '{"title":"UPS Battery 12V 9Ah","code":"BAT-12V9AH","type":"spare_parts","available_quantity":12,"warehouse":"WHS_A","unit_cost":18.9}'
echo "Inventory created."

# 5) Equipment (parent_geo.code must exist)
mk_eq(){ curl -s -X POST "$API/equipment" -H "$AUTH" -H "Content-Type: application/json" -d "$1"; }
echo "Creating equipment..."
EQ_CHILLER=$(mk_eq "{\"guid\":\"$(uuidgen)\",\"nom_equipement\":\"Chiller CH-1\",\"code\":\"CH-1\",\"type_ifc\":\"Chiller\",\"parent_geo\":{\"code\":\"CHILL_RM_A\",\"nom\":\"Chiller Room\"},\"manufacturer\":\"Trane\",\"model\":\"RTAC 250\"}" | jq -r .id)
EQ_AHU=$(mk_eq "{\"guid\":\"$(uuidgen)\",\"nom_equipement\":\"Air Handling Unit AHU-A1\",\"code\":\"AHU-A1\",\"type_ifc\":\"AirHandlingUnit\",\"parent_geo\":{\"code\":\"F2_A\",\"nom\":\"Floor 2\"},\"manufacturer\":\"Daikin\",\"model\":\"AHU-42\"}" | jq -r .id)
EQ_COMP=$(mk_eq "{\"guid\":\"$(uuidgen)\",\"nom_equipement\":\"Air Compressor COMP-1\",\"code\":\"COMP-1\",\"type_ifc\":\"Compressor\",\"parent_geo\":{\"code\":\"COMP_RM_A\",\"nom\":\"Compressor Room\"},\"manufacturer\":\"Atlas Copco\",\"model\":\"GA37\"}" | jq -r .id)
EQ_CNC=$(mk_eq "{\"guid\":\"$(uuidgen)\",\"nom_equipement\":\"CNC Milling CNC-01\",\"code\":\"CNC-01\",\"type_ifc\":\"CNC\",\"parent_geo\":{\"code\":\"PROD_A\",\"nom\":\"Production Line 1\"},\"manufacturer\":\"DMG Mori\",\"model\":\"DMU 75\"}" | jq -r .id)
EQ_UPS=$(mk_eq "{\"guid\":\"$(uuidgen)\",\"nom_equipement\":\"UPS UPS-1\",\"code\":\"UPS-1\",\"type_ifc\":\"UPS\",\"parent_geo\":{\"code\":\"F1_A\",\"nom\":\"Floor 1\"},\"manufacturer\":\"APC\",\"model\":\"Symmetra\"}" | jq -r .id)
echo "Equipment: $EQ_CHILLER $EQ_AHU $EQ_COMP $EQ_CNC $EQ_UPS"

# 6) Tasks (use equipment IDs)
mk_task(){ curl -s -X POST "$API/tasks" -H "$AUTH" -H "Content-Type: application/json" -d "$1"; }
now=$(date -Iseconds)
tomorrow=$(date -Iseconds -d "+1 day")
echo "Creating tasks..."
T1=$(mk_task "{\"title\":\"URGENT: Chiller leak detected\",\"description\":\"Operator reported glycol leak\",\"priority\":\"urgent\",\"type\":\"urgent\",\"equipment_id\":\"$EQ_CHILLER\",\"location\":\"CHILL_RM_A\",\"scheduled_date\":\"$now\",\"estimated_duration\":120,\"is_urgent\":true}" | jq -r .id)
T2=$(mk_task "{\"title\":\"Quarterly filter change AHU-A1\",\"description\":\"Replace 10um filters\",\"priority\":\"standard\",\"type\":\"maintenance\",\"equipment_id\":\"$EQ_AHU\",\"location\":\"F2_A\",\"scheduled_date\":\"$tomorrow\",\"estimated_duration\":60}" | jq -r .id)
T3=$(mk_task "{\"title\":\"CNC spindle vibration\",\"description\":\"Vibration exceeds threshold\",\"priority\":\"high\",\"type\":\"one_off\",\"equipment_id\":\"$EQ_CNC\",\"location\":\"PROD_A\",\"scheduled_date\":\"$now\",\"estimated_duration\":90,\"is_urgent\":true}" | jq -r .id)
T4=$(mk_task "{\"title\":\"Compressor preventive maintenance\",\"description\":\"Quarterly PM\",\"priority\":\"standard\",\"type\":\"periodic\",\"equipment_id\":\"$EQ_COMP\",\"location\":\"COMP_RM_A\",\"scheduled_date\":\"$tomorrow\",\"estimated_duration\":120}" | jq -r .id)
echo "Tasks: $T1 $T2 $T3 $T4"

# 7) Performers, time tracking, materials, attachments on T1
echo "Adding task performers/materials/attachments and time logs..."
curl -s -X POST "$API/tasks/$T1/performers" -H "$AUTH" -H "Content-Type: application/json" \
  -d "{\"employee_id\":\"$EMP_TECH_1\",\"role_in_task\":\"lead\"}" >/dev/null
curl -s -X POST "$API/tasks/$T1/performers" -H "$AUTH" -H "Content-Type: application/json" \
  -d "{\"employee_id\":\"$EMP_TECH_2\",\"role_in_task\":\"assistant\"}" >/dev/null

curl -s -X POST "$API/tasks/$T1/start" -H "$AUTH" -H "Content-Type: application/json" \
  -d "{\"performer_id\":\"$EMP_TECH_1\",\"note\":\"Starting diagnosis\"}" >/dev/null
sleep 1
curl -s -X POST "$API/tasks/$T1/stop" -H "$AUTH" -H "Content-Type: application/json" \
  -d "{\"performer_id\":\"$EMP_TECH_1\",\"note\":\"Leak isolated\"}" >/dev/null

curl -s -X POST "$API/tasks/$T1/materials" -H "$AUTH" -H "Content-Type: application/json" \
  -d '{"material_name":"Hydraulic Oil ISO 46 (20L)","quantity":2,"unit_cost":35}' >/dev/null
curl -s -X POST "$API/tasks/$T1/attachments" -H "$AUTH" -H "Content-Type: application/json" \
  -d '{"url":"https://example.com/chiller_photo.jpg","filename":"chiller_photo.jpg","content_type":"image/jpeg"}' >/dev/null

# 8) Quick checks (GET)
echo "Urgent tasks:"
curl -s "$API/tasks/urgent" -H "$AUTH" | jq '.[].title'

echo "T1 time-logs:"
curl -s "$API/tasks/$T1/time-logs" -H "$AUTH" | jq

echo "T1 performers:"
curl -s "$API/tasks/$T1/performers" -H "$AUTH" | jq

echo "T1 materials:"
curl -s "$API/tasks/$T1/materials" -H "$AUTH" | jq

echo "T1 attachments:"
curl -s "$API/tasks/$T1/attachments" -H "$AUTH" | jq

echo "Done."