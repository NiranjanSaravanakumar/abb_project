#!/usr/bin/env python3
"""
Development startup script for Workshop-Watch
Starts both Flask backend and React frontend
"""

import subprocess
import sys
import os
import time
from pathlib import Path

def start_flask_backend():
    """Start the Flask backend server"""
    print("🚀 Starting Flask backend...")
    try:
        # Start Flask backend
        flask_process = subprocess.Popen([
            sys.executable, "app.py"
        ], cwd=os.getcwd())
        
        print("✅ Flask backend started on http://localhost:5000")
        return flask_process
    except Exception as e:
        print(f"❌ Failed to start Flask backend: {e}")
        return None

def start_react_frontend():
    """Start the React frontend development server"""
    print("🚀 Starting React frontend...")
    try:
        # Navigate to the React app directory
        react_dir = Path("workshop-watch-dashboard")
        if not react_dir.exists():
            print("❌ React app directory not found!")
            return None
            
        # Start React development server
        react_process = subprocess.Popen([
            "npm", "run", "dev"
        ], cwd=react_dir)
        
        print("✅ React frontend started on http://localhost:3000")
        return react_process
    except Exception as e:
        print(f"❌ Failed to start React frontend: {e}")
        return None

def main():
    """Main function to start both servers"""
    print("🏭 Workshop-Watch Development Environment")
    print("=" * 50)
    
    # Start Flask backend
    flask_process = start_flask_backend()
    if not flask_process:
        print("❌ Cannot start development environment without backend")
        sys.exit(1)
    
    # Wait a moment for Flask to start
    time.sleep(2)
    
    # Start React frontend
    react_process = start_react_frontend()
    if not react_process:
        print("⚠️  Frontend failed to start, but backend is running")
        print("   You can still access the API at http://localhost:5000")
    
    print("\n" + "=" * 50)
    print("🌐 Development servers are running:")
    print("   Backend API: http://localhost:5000")
    print("   Frontend UI: http://localhost:3000")
    print("\nPress Ctrl+C to stop all servers")
    print("=" * 50)
    
    try:
        # Keep the script running
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        print("\n🛑 Stopping development servers...")
        
        if flask_process:
            flask_process.terminate()
            print("✅ Flask backend stopped")
        
        if react_process:
            react_process.terminate()
            print("✅ React frontend stopped")
        
        print("👋 Development environment stopped")

if __name__ == "__main__":
    main() 