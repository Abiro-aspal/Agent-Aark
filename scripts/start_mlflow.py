#!/usr/bin/env python3
"""
AGENT AARK - MLflow Tracking Server Launcher
Starts a standalone MLflow Tracking Server UI on http://127.0.0.1:5000
and syncs runs stored by AGENT AARK.
"""

import sys
import subprocess
import os

def main():
    print("==================================================================")
    print(" AGENT AARK - MLflow Tracking Server Launcher")
    print("==================================================================")

    # Check if mlflow is installed
    try:
        import mlflow
        print(f"[✓] MLflow version {mlflow.__version__} detected.")
    except ImportError:
        print("[!] MLflow not found in python environment. Installing mlflow...")
        try:
            subprocess.check_call([sys.executable, "-m", "pip", "install", "mlflow"])
            print("[✓] Successfully installed MLflow.")
        except Exception as e:
            print(f"[✗] Failed to install mlflow automatically: {e}")
            print("Please run: pip install mlflow")
            sys.exit(1)

    backend_dir = os.path.join(os.getcwd(), ".data", "mlflow")
    os.makedirs(backend_dir, exist_ok=True)
    backend_uri = f"sqlite:///{os.path.abspath(backend_dir)}/mlflow.db"
    artifacts_dir = os.path.join(backend_dir, "artifacts")
    os.makedirs(artifacts_dir, exist_ok=True)

    print(f"[*] SQLite Database URI: {backend_uri}")
    print(f"[*] Artifacts Location:  {artifacts_dir}")
    print("[*] Starting MLflow UI on http://127.0.0.1:5000 ...")
    print("[*] Set MLFLOW_TRACKING_URI=http://localhost:5000 in your .env.local to stream directly.")
    print("Press Ctrl+C to stop the server.")

    cmd = [
        sys.executable,
        "-m",
        "mlflow",
        "server",
        "--host",
        "127.0.0.1",
        "--port",
        "5000",
        "--backend-store-uri",
        backend_uri,
        "--default-artifact-root",
        artifacts_dir,
    ]

    try:
        subprocess.run(cmd)
    except KeyboardInterrupt:
        print("\n[!] MLflow server stopped.")

if __name__ == "__main__":
    main()

