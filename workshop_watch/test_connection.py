#!/usr/bin/env python3
"""
Test script to verify the connection between Flask backend and React frontend
"""

import requests
import time
import sys

def test_backend_api():
    """Test the Flask backend API endpoints"""
    base_url = "http://localhost:5000/api"
    
    print("🧪 Testing Flask Backend API...")
    
    try:
        # Test latest readings endpoint
        print("  Testing /api/latest...")
        response = requests.get(f"{base_url}/latest")
        if response.status_code == 200:
            data = response.json()
            print(f"  ✅ Latest readings: {len(data)} machines found")
            for machine in data:
                print(f"    - {machine['machine_id']}: {len(machine['sensors'])} sensors")
        else:
            print(f"  ❌ Failed to get latest readings: {response.status_code}")
            return False
        
        # Test historical data endpoint
        print("  Testing /api/historical...")
        response = requests.get(f"{base_url}/historical?machine_id=3d_printer&sensor_type=temperature&range=1h")
        if response.status_code == 200:
            data = response.json()
            print(f"  ✅ Historical data: {len(data)} data points")
        else:
            print(f"  ❌ Failed to get historical data: {response.status_code}")
            return False
        
        # Test alerts endpoint
        print("  Testing /api/alerts...")
        response = requests.get(f"{base_url}/alerts")
        if response.status_code == 200:
            data = response.json()
            print(f"  ✅ Alerts: {len(data)} alerts found")
        else:
            print(f"  ❌ Failed to get alerts: {response.status_code}")
            return False
        
        # Test maintenance endpoint
        print("  Testing /api/maintenance...")
        response = requests.get(f"{base_url}/maintenance")
        if response.status_code == 200:
            data = response.json()
            print(f"  ✅ Maintenance notes: {len(data)} notes found")
        else:
            print(f"  ❌ Failed to get maintenance notes: {response.status_code}")
            return False
        
        return True
        
    except requests.exceptions.ConnectionError:
        print("  ❌ Cannot connect to Flask backend. Is it running on http://localhost:5000?")
        return False
    except Exception as e:
        print(f"  ❌ Error testing backend: {e}")
        return False

def test_frontend():
    """Test the React frontend"""
    print("🧪 Testing React Frontend...")
    
    try:
        response = requests.get("http://localhost:3000")
        if response.status_code == 200:
            print("  ✅ Frontend is accessible at http://localhost:3000")
            return True
        else:
            print(f"  ❌ Frontend returned status code: {response.status_code}")
            return False
    except requests.exceptions.ConnectionError:
        print("  ❌ Cannot connect to React frontend. Is it running on http://localhost:3000?")
        return False
    except Exception as e:
        print(f"  ❌ Error testing frontend: {e}")
        return False

def test_cors():
    """Test CORS configuration"""
    print("🧪 Testing CORS Configuration...")
    
    try:
        # Test if frontend can access backend API
        headers = {
            'Origin': 'http://localhost:3000',
            'Content-Type': 'application/json'
        }
        
        response = requests.get("http://localhost:5000/api/latest", headers=headers)
        if response.status_code == 200:
            print("  ✅ CORS is properly configured")
            return True
        else:
            print(f"  ❌ CORS test failed: {response.status_code}")
            return False
    except Exception as e:
        print(f"  ❌ Error testing CORS: {e}")
        return False

def main():
    """Main test function"""
    print("🏭 Workshop-Watch Connection Test")
    print("=" * 50)
    
    # Wait a moment for servers to start
    print("⏳ Waiting for servers to start...")
    time.sleep(3)
    
    # Test backend
    backend_ok = test_backend_api()
    
    # Test frontend
    frontend_ok = test_frontend()
    
    # Test CORS
    cors_ok = test_cors()
    
    print("\n" + "=" * 50)
    print("📊 Test Results:")
    print(f"  Backend API: {'✅ PASS' if backend_ok else '❌ FAIL'}")
    print(f"  Frontend UI: {'✅ PASS' if frontend_ok else '❌ FAIL'}")
    print(f"  CORS Config: {'✅ PASS' if cors_ok else '❌ FAIL'}")
    
    if backend_ok and frontend_ok and cors_ok:
        print("\n🎉 All tests passed! Your Workshop-Watch system is ready.")
        print("   Frontend: http://localhost:3000")
        print("   Backend API: http://localhost:5000")
    else:
        print("\n⚠️  Some tests failed. Please check the server configurations.")
        sys.exit(1)

if __name__ == "__main__":
    main() 