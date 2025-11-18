#!/usr/bin/env python3
"""
Debug script to check what routes are actually registered
"""

import sys
sys.path.insert(0, 'venv/lib/python3.11/site-packages')

try:
    from main import app
    print("✅ Successfully imported main app")
    
    print(f"\n📋 Total routes: {len(app.routes)}")
    
    # List all routes
    print("\n🛣️ All registered routes:")
    for i, route in enumerate(app.routes, 1):
        if hasattr(route, 'path'):
            methods = getattr(route, 'methods', ['GET'])
            print(f"  {i:2d}. {', '.join(methods):12} {route.path}")
    
    # Check specifically for auth routes
    auth_routes = []
    for route in app.routes:
        if hasattr(route, 'path') and 'auth' in route.path:
            auth_routes.append(route)
    
    print(f"\n🔐 Authentication routes found: {len(auth_routes)}")
    for route in auth_routes:
        methods = getattr(route, 'methods', ['GET'])
        print(f"   {', '.join(methods):12} {route.path}")
    
    if not auth_routes:
        print("❌ No authentication routes found!")
        print("\n🔍 Checking for import errors...")
        
        # Try importing auth module directly
        try:
            from auth import AuthManager
            print("✅ auth module imports successfully")
        except Exception as e:
            print(f"❌ auth module import failed: {e}")
        
        # Check if auth endpoints are defined but not registered
        import inspect
        from main import app
        
        # Look for functions that might be auth endpoints
        main_module = sys.modules['main']
        for name, obj in inspect.getmembers(main_module):
            if callable(obj) and ('auth' in name.lower() or 'login' in name.lower()):
                print(f"   Found function: {name}")

except Exception as e:
    print(f"❌ Failed to import main app: {e}")
    import traceback
    traceback.print_exc()
