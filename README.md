# Q-SHIELD X — Hybrid Quantum AI Healthcare Intelligence

A futuristic 3D holographic human anatomy and healthcare intelligence multi-page frontend built strictly with **HTML5**, **CSS3**, **Vanilla JavaScript**, **Three.js**, **GSAP**, **Chart.js**, and **Lucide**.

## Running in VS Code
1. Open the `Q-SHIELD-X` folder in VS Code.
2. Install the Python dependencies and start the FastAPI app as described below.
3. Open `http://127.0.0.1:3000/`. FastAPI serves both the site and its API; opening the HTML through `file://` or a separate static server will not connect registration to MySQL.

## Run the FastAPI app with MySQL and Groq
The FastAPI server serves the website, accepts registrations at `POST /add-user`, saves dashboard health details at `POST /api/patient-details`, proxies `/api/care/chat` to Groq, and exposes `/api/health/mysql` for a connection check. Open `/db-status.html` for a readable MySQL connection status with host, port, and schema; SQLite is shown as not configured because this app uses MySQL. The Quantum AI page calls `POST /api/quantum/train` to train a PennyLane variational quantum classifier on a deterministic synthetic dataset using the local `default.qubit` statevector simulator. This is not a clinical model or a quantum-hardware run. Registration stores only a name and email; it does not store passwords or provide real authentication. Successful Q-Care exchanges are stored in `qx_chat_history`, and the dashboard collector writes profile and health-history details to `patient_details`. All three tables are defined in `database.sql`; run the updated SQL file against the selected schema before using the collector.

The dashboard collector is an unauthenticated prototype and does not encrypt health details. Use fictitious data only; do not expose the app publicly or enter real personal or health information.

The server loads `GROQ_API_KEY` from the root `.env` file and calls Groq's Responses API using `openai/gpt-oss-20b` by default. `.env` is ignored by Git; enter a fresh key there and never put it in browser JavaScript or commit it. The running server reads the key at startup, so restart it after changing `.env`.

In Windows PowerShell, from the project folder:
```powershell
py -m pip install -r requirements.txt
# Create/select a MySQL schema named my_website_db in MySQL Workbench,
# then run database.sql against that schema before starting the server.
$env:MYSQL_HOST = "localhost"
$env:MYSQL_PORT = "3306"
$env:MYSQL_DATABASE = "my_website_db"
$env:MYSQL_USER = "root"
$secureDbPassword = Read-Host "MySQL password" -AsSecureString
$dbCredential = New-Object System.Net.NetworkCredential('', $secureDbPassword)
$env:MYSQL_PASSWORD = $dbCredential.Password
# Optional for remote MySQL: provide the server's CA certificate.
# $env:MYSQL_SSL_CA = "C:\path\to\mysql-ca.pem"
py .\server.py
```
Open `http://127.0.0.1:3000/login.html` to try registration and `http://127.0.0.1:3000/api/health/mysql` to check MySQL. Stop the server with Ctrl+C and clear the database password from that PowerShell session with `Remove-Item Env:MYSQL_PASSWORD; Remove-Variable secureDbPassword, dbCredential`. Set `GROQ_MODEL` in `.env` to select another supported model. Chat messages are sent to Groq; avoid entering sensitive personal or health information.

### This workstation's local MySQL setup
MySQL Community Server 8.4.9 is installed under the current Windows user's profile and listens only on `127.0.0.1:3306`. It runs as a user process rather than a Windows service because this setup did not have administrator access. The local schema is initialized from `database.sql`; startup credentials are DPAPI-protected for the current Windows account and are not stored in the repository. The launcher binds the site to the active Wi-Fi IPv4 address and the firewall rule allows TCP 3000 only from the local subnet. From a phone on this trusted Wi-Fi, open `http://<PC-Wi-Fi-IPv4>:3000/login.html` (for example, `http://10.197.55.248:3000/login.html`). Do not expose this unauthenticated prototype to public networks or the internet. From the project folder, start or restart MySQL and the site with:
```powershell
py .\start.py
```
This Python launcher runs the existing Windows startup script, preserving its local database credentials and Wi-Fi binding.

For deployment, use an HTTPS reverse proxy, leave database and Groq credentials in the hosting environment, and add real server-side authentication before exposing registration or chat publicly. MySQL SSL certificate and identity verification are enabled for remote database hosts.

## Architecture & Modules
- `index.html`: Cinematic 3D holographic human hero, Digital Human Intelligence hub, 9-scene GSAP + Three.js scroll storytelling, Six Core Modules, and Hardware-to-Hologram pipeline.
- `human-body.html`: Interactive 3D anatomy explorer containing 17 selectable anatomical structures/organs (`brain`, `heart`, `lungs`, `liver`, `stomach`, `pancreas`, `gallbladder`, `spleen`, `intestines`, `kidneys`, `skeleton`, `head`, `neck`, `chest`, `abdomen`, `arms`, `legs`), an auto-rotating muscle/skeleton model with translucent body layers and organs positioned behind them, illustrative liver and segmented bowel geometry, major vessels, toggleable body surface, muscle, and skeletal layers, projected hotspots, camera controls, and a per-profile form for recording existing diagnoses by body area.
- `dashboard.html`: Patient health intelligence console with a MySQL-backed profile and health-details collector, simulated telemetry, notifications, and report history.
- `heartbeat.html`: Q-HEART & Q-HEALTH MONITOR with simulated ECG trace, an auto-rotating realistic 3D cutaway heart with animated pulse, and MAX30102/AD8232 hardware distinction.
- `server.py`: FastAPI server, user registration endpoint, server-side Groq chat proxy, and MySQL health check.
- `database.sql`: Creates the `users`, `qx_chat_history`, and `patient_details` tables.
- `quantum-ai.html` and `pennylane_model.py`: PennyLane variational quantum classifier with angle encoding, strongly entangling layers, simulator-based gradient training, and synthetic training/validation metrics.
- `reports.html`: Q-REPORT INTELLIGENCE with drag-and-drop PDF/image upload, 3D document laser scanner, simulated OCR stages, and structured lab range table.
- `explain-ai.html` & `risk-engine.html`: Connected SHAP/LIME explainability and calibrated risk estimation simulator with uncertainty bounds and limitations.
- `chatbot.html`: Q-CARE holographic AI assistant with Web Speech API voice input, TTS, typing indicator, local history, and emergency red-flag escalation.
- `doctors.html` & `login.html`: Specialist directory and local sign-in; registration saves name/email through FastAPI to MySQL.

## Important Disclaimers
- Anatomy GLB assets in `assets/models/` are educational models released under CC0 by [Grab3D](https://grab3d.com/license/): [Human Heart Cutaway](https://grab3d.com/models/anatomy/human-heart-cutaway/), [Human Muscles](https://grab3d.com/models/anatomy/human-muscles/), and [Human Skeleton](https://grab3d.com/models/anatomy/human-skeleton/). They are not clinically validated.
- The supplied full-body image is a 2D reference; the selectable 3D organs are illustrative procedural approximations, not a reconstruction of exact source geometry.
- The anatomy explorer's condition records are stored in browser `localStorage` under the signed-in profile email, and are not encrypted or sent to a healthcare provider. The dashboard detail collector stores profile and health-history entries in MySQL without authentication or encryption. Use fictitious data only; neither feature diagnoses or replaces clinical care.
- Telemetry, ECG waveforms, OCR extractions, SHAP/LIME values, and Quantum ML benchmarks are simulated or illustrative. Q-Care sends messages to Groq when the Python backend is running; avoid entering sensitive personal or health information.
- Not a medical device; never intended for clinical diagnosis or emergency decision-making.
