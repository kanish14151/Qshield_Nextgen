import os
import subprocess
import sys
from pathlib import Path


def main() -> int:
    project_root = Path(__file__).resolve().parent
    local_app_data = os.environ.get("LOCALAPPDATA")
    if not local_app_data:
        print("LOCALAPPDATA is not set; this launcher requires Windows.", file=sys.stderr)
        return 1

    launcher = Path(local_app_data) / "QShieldX" / "Start-QShield.ps1"
    if not launcher.is_file():
        print(f"Q-SHIELD startup script was not found: {launcher}", file=sys.stderr)
        return 1

    result = subprocess.run(
        [
            "powershell.exe",
            "-NoProfile",
            "-ExecutionPolicy",
            "Bypass",
            "-File",
            str(launcher),
        ],
        cwd=project_root,
        check=False,
    )
    return result.returncode


if __name__ == "__main__":
    raise SystemExit(main())
