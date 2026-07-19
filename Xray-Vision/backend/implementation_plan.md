# Implementation Plan

## Goal
Restore the AI inference pipeline so that the `/api/detect` endpoint works correctly. This involves:
1. Installing missing Python packages defined in `requirements.txt`.
2. Fixing a syntax error in the DenseNet checkpoint loading logic.
3. Verifying model weight files are present (they already are).
4. Restarting the Flask server and testing the detection endpoint.
5. Ensuring any additional runtime errors are addressed.

## User Review Required
- Approve running `pip install -r requirements.txt` in the backend virtual environment.
- Approve modification of `backend/app.py` to correct the `any` expression.

## Open Questions
> [!IMPORTANT]
> Do you want the server to be restarted automatically after the changes, or will you handle the restart manually?

## Proposed Changes
---
### Backend
#### [MODIFY] [app.py](file:///c:/Users/Admin/Documents/bone-fracture-app/backend/app.py)
- Fix the malformed `any` call that checks for checkpoint keys.
- Optionally add a guard to log a clear error if the checkpoint shape mismatches.

#### [NEW] [install_deps.sh](file:///c:/Users/Admin/Documents/bone-fracture-app/backend/install_deps.sh)
- Simple shell script that runs `pip install -r requirements.txt` within the project's virtual environment.

---
## Verification Plan
### Automated Tests
- Run `python -c "import torch; print(torch.__version__)"` to confirm torch is installed.
- Execute a curl POST to `/api/detect` with a sample X‑ray image and verify JSON contains `detection` and `densenet` data.

### Manual Verification
- Open the web UI, upload a scan, and confirm the 3‑D viewer renders and the AI summary appears without the "detection failed" error.
