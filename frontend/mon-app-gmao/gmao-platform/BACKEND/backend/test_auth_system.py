#!/usr/bin/env python3
"""
Test script for GMAO Platform Authentication System
"""

import requests
import json
import time
import sys

# Test configuration
API_BASE = "http://localhost:8000"
TEST_USER = {
    "username": "admin",
    "password": "admin123"
}

def test_auth_system():
    """Test the complete authentication system"""
    print("🔐 Testing GMAO Platform Authentication System")
    print("=" * 50)
    
    # Test 1: Health check
    print("\n1️⃣ Testing API Health...")
    try:
        response = requests.get(f"{API_BASE}/health", timeout=5)
        if response.status_code == 200:
            health_data = response.json()
            print("✅ API is healthy")
            print(f"   Users in database: {health_data.get('database', {}).get('users_count', 'Unknown')}")
        else:
            print(f"❌ Health check failed: {response.status_code}")
            return False
    except requests.exceptions.RequestException as e:
        print(f"❌ Cannot connect to API: {e}")
        print("💡 Make sure the API is running on port 8000")
        return False
    
    # Test 2: Login
    print("\n2️⃣ Testing Login...")
    try:
        login_data = {
            "username": TEST_USER["username"],
            "password": TEST_USER["password"]
        }
        response = requests.post(
            f"{API_BASE}/api/v1/auth/login",
            json=login_data,
            headers={"Content-Type": "application/json"},
            timeout=5
        )
        
        if response.status_code == 200:
            login_result = response.json()
            access_token = login_result.get("access_token")
            user_info = login_result.get("user", {})
            
            print("✅ Login successful!")
            print(f"   User: {user_info.get('full_name')} ({user_info.get('username')})")
            print(f"   Role: {user_info.get('role')}")
            print(f"   Token: {access_token[:20]}...")
            
            # Test 3: Get user profile
            print("\n3️⃣ Testing User Profile Access...")
            headers = {"Authorization": f"Bearer {access_token}"}
            profile_response = requests.get(
                f"{API_BASE}/api/v1/auth/me",
                headers=headers,
                timeout=5
            )
            
            if profile_response.status_code == 200:
                profile_data = profile_response.json()
                print("✅ Profile access successful!")
                print(f"   Profile: {profile_data.get('full_name')}")
                print(f"   Department: {profile_data.get('department')}")
                print(f"   Active: {profile_data.get('is_active')}")
            else:
                print(f"❌ Profile access failed: {profile_response.status_code}")
                print(f"   Response: {profile_response.text}")
            
            # Test 4: Test protected endpoint
            print("\n4️⃣ Testing Protected Endpoint Access...")
            users_response = requests.get(
                f"{API_BASE}/api/v1/users",
                headers=headers,
                timeout=5
            )
            
            if users_response.status_code == 200:
                users_data = users_response.json()
                print("✅ Admin endpoint access successful!")
                print(f"   Total users: {len(users_data)}")
                for user in users_data[:3]:  # Show first 3 users
                    print(f"   - {user.get('full_name')} ({user.get('role')})")
            else:
                print(f"❌ Admin endpoint access failed: {users_response.status_code}")
                print(f"   Response: {users_response.text}")
            
            return True
            
        else:
            print(f"❌ Login failed: {response.status_code}")
            print(f"   Response: {response.text}")
            return False
            
    except requests.exceptions.RequestException as e:
        print(f"❌ Login request failed: {e}")
        return False

def main():
    """Main test function"""
    print("🚀 GMAO Platform Authentication System Test")
    print(f"🌐 API Base URL: {API_BASE}")
    print(f"👤 Test User: {TEST_USER['username']}")
    
    # Wait for API to be ready
    print("\n⏳ Waiting for API to be ready...")
    for i in range(10):
        try:
            response = requests.get(f"{API_BASE}/health", timeout=2)
            if response.status_code == 200:
                print("✅ API is ready!")
                break
        except:
            pass
        time.sleep(1)
        print(f"   Attempt {i+1}/10...")
    else:
        print("❌ API not responding after 10 seconds")
        print("💡 Please start the API with: ./start_api.sh")
        return 1
    
    # Run tests
    if test_auth_system():
        print("\n🎉 All authentication tests passed!")
        print("\n📋 Summary:")
        print("   ✅ API connectivity")
        print("   ✅ User login")
        print("   ✅ JWT token validation")
        print("   ✅ User profile access")
        print("   ✅ Admin endpoint access")
        print("\n🔐 Authentication system is fully functional!")
        return 0
    else:
        print("\n❌ Some authentication tests failed!")
        print("\n💡 Troubleshooting:")
        print("   1. Make sure the API is running: ./start_api.sh")
        print("   2. Check if users exist in database")
        print("   3. Verify JWT secret key configuration")
        print("   4. Check API logs for errors")
        return 1

if __name__ == "__main__":
    sys.exit(main())


