#!/bin/bash
# GMAO Platform API Testing Script

echo "🧪 Testing GMAO Platform API..."
echo "=================================="

# Base URL
BASE_URL="http://localhost:8000"

echo ""
echo "1️⃣ Testing Health Check..."
curl -s "$BASE_URL/health" | python3 -m json.tool || echo "❌ Health check failed"

echo ""
echo "2️⃣ Testing Root Endpoint..."
curl -s "$BASE_URL/" | head -5

echo ""
echo "3️⃣ Testing Equipment Endpoints..."
echo "📋 GET /api/v1/equipment"
curl -s "$BASE_URL/api/v1/equipment" | python3 -m json.tool | head -10

echo ""
echo "📋 GET /api/v1/equipements (Legacy)"
curl -s "$BASE_URL/api/v1/equipements" | python3 -m json.tool | head -10

echo ""
echo "4️⃣ Testing Tasks Endpoints..."
echo "📋 GET /api/v1/tasks"
curl -s "$BASE_URL/api/v1/tasks" | python3 -m json.tool | head -10

echo ""
echo "5️⃣ Testing Employees Endpoints..."
echo "📋 GET /api/v1/employees"
curl -s "$BASE_URL/api/v1/employees" | python3 -m json.tool | head -10

echo ""
echo "6️⃣ Testing Inventory Endpoints..."
echo "📋 GET /api/v1/inventory"
curl -s "$BASE_URL/api/v1/inventory" | python3 -m json.tool | head -10

echo ""
echo "7️⃣ Testing Analytics Endpoints..."
echo "📊 GET /api/v1/analytics/kpis"
curl -s "$BASE_URL/api/v1/analytics/kpis" | python3 -m json.tool | head -10

echo ""
echo "8️⃣ Testing Locations (Available via Equipment)..."
echo "📍 Equipment should show location relationships"
echo "(No direct /locations endpoint - data comes via equipment)"

echo ""
echo "9️⃣ Testing POST Endpoint (Create Equipment)..."
curl -X POST "$BASE_URL/api/v1/equipment" \
  -H "Content-Type: application/json" \
  -d '{
    "guid": "TEST-001",
    "nom_equipement": "Test Equipment",
    "type_ifc": "IfcTestType",
    "type_equipement_coswin": "TEST_TYPE",
    "location_code": "LOC_TECH_001",
    "status": "OPERATIONAL"
  }' | python3 -m json.tool

echo ""
echo "🔟 Testing Documentation..."
echo "📖 OpenAPI available at: $BASE_URL/docs"
echo "📖 ReDoc available at: $BASE_URL/redoc"

echo ""
echo "✅ API Testing Complete!"
echo "🌐 Access the interactive docs at: http://localhost:8000/docs"


echo "🧪 Testing GMAO Platform API..."
echo "=================================="

# Base URL
BASE_URL="http://localhost:8000"

echo ""
echo "1️⃣ Testing Health Check..."
curl -s "$BASE_URL/health" | python3 -m json.tool || echo "❌ Health check failed"

echo ""
echo "2️⃣ Testing Root Endpoint..."
curl -s "$BASE_URL/" | head -5

echo ""
echo "3️⃣ Testing Equipment Endpoints..."
echo "📋 GET /api/v1/equipment"
curl -s "$BASE_URL/api/v1/equipment" | python3 -m json.tool | head -10

echo ""
echo "📋 GET /api/v1/equipements (Legacy)"
curl -s "$BASE_URL/api/v1/equipements" | python3 -m json.tool | head -10

echo ""
echo "4️⃣ Testing Tasks Endpoints..."
echo "📋 GET /api/v1/tasks"
curl -s "$BASE_URL/api/v1/tasks" | python3 -m json.tool | head -10

echo ""
echo "5️⃣ Testing Employees Endpoints..."
echo "📋 GET /api/v1/employees"
curl -s "$BASE_URL/api/v1/employees" | python3 -m json.tool | head -10

echo ""
echo "6️⃣ Testing Inventory Endpoints..."
echo "📋 GET /api/v1/inventory"
curl -s "$BASE_URL/api/v1/inventory" | python3 -m json.tool | head -10

echo ""
echo "7️⃣ Testing Analytics Endpoints..."
echo "📊 GET /api/v1/analytics/kpis"
curl -s "$BASE_URL/api/v1/analytics/kpis" | python3 -m json.tool | head -10

echo ""
echo "8️⃣ Testing Locations (Available via Equipment)..."
echo "📍 Equipment should show location relationships"
echo "(No direct /locations endpoint - data comes via equipment)"

echo ""
echo "9️⃣ Testing POST Endpoint (Create Equipment)..."
curl -X POST "$BASE_URL/api/v1/equipment" \
  -H "Content-Type: application/json" \
  -d '{
    "guid": "TEST-001",
    "nom_equipement": "Test Equipment",
    "type_ifc": "IfcTestType",
    "type_equipement_coswin": "TEST_TYPE",
    "location_code": "LOC_TECH_001",
    "status": "OPERATIONAL"
  }' | python3 -m json.tool

echo ""
echo "🔟 Testing Documentation..."
echo "📖 OpenAPI available at: $BASE_URL/docs"
echo "📖 ReDoc available at: $BASE_URL/redoc"

echo ""
echo "✅ API Testing Complete!"
echo "🌐 Access the interactive docs at: http://localhost:8000/docs"


