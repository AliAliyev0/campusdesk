\# CampusDesk Installation \& Demo Setup Guide



This guide walks through setting up CampusDesk locally from scratch using Docker Compose, loading synthetic demo data, and resetting the environment.



\## Prerequisites



\- \*\*Git\*\*

\- \*\*Docker Desktop\*\* (with Docker Compose v2)



\### Windows Additional Notes

Docker Desktop on Windows requires \*\*Virtual Machine Platform\*\* and \*\*WSL 2\*\*. If Docker Desktop shows an error on startup:



1\. Open \*\*PowerShell as Administrator\*\* and enable Virtual Machine Platform:



&#x20;      Enable-WindowsOptionalFeature -Online -FeatureName VirtualMachinePlatform



&#x20;  Restart your computer when prompted.



2\. If Docker Desktop reports that WSL is not installed, run in Administrator PowerShell:



&#x20;      wsl --install



&#x20;  Restart your computer once WSL installation finishes, then open Docker Desktop and wait until the bottom-left indicator shows \*\*Engine running\*\*.



\---



\## Quick Start (with Demo Data)



1\. \*\*Clone the repository:\*\*



&#x20;      git clone <repository-url>

&#x20;      cd campusdesk



2\. \*\*Start the application with the `availability-demo` profile:\*\*



&#x20;  - \*\*macOS / Linux / Git Bash:\*\*



&#x20;        SPRING\_PROFILES\_ACTIVE=availability-demo docker compose up --build -d



&#x20;  - \*\*Windows (PowerShell):\*\*



&#x20;        $env:SPRING\_PROFILES\_ACTIVE="availability-demo"

&#x20;        docker compose up --build -d



&#x20;  \*(The first run may take 2–5 minutes while Maven dependencies and container images are downloaded and built.)\*



3\. \*\*Verify the application health:\*\*



&#x20;  - \*\*macOS / Linux:\*\*



&#x20;        curl --fail --retry 20 --retry-delay 2 --retry-all-errors http://localhost:8080/actuator/health



&#x20;  - \*\*Windows (PowerShell):\*\*



&#x20;        curl.exe http://localhost:8080/actuator/health



&#x20;  Expected response: `{"status":"UP"}`



4\. \*\*Open CampusDesk in your browser:\*\*

&#x20;  Navigate to \[http://localhost:8080](http://localhost:8080).



\---



\## Demo Accounts (Synthetic Data)



When started with `SPRING\_PROFILES\_ACTIVE=availability-demo`, CampusDesk automatically seeds sample rooms, reservations, and synthetic accounts (when the database is empty):



| Username | Role | Password |

|---|---|---|

| `aylin` | Student | `campusdesk-demo` |

| `mehmet` | Student | `campusdesk-demo` |

| `facilities` | Admin | `campusdesk-demo` |



\---



\## Resetting the Demo Environment



To wipe all local demo data and start fresh with clean synthetic data:



\- \*\*macOS / Linux / Git Bash:\*\*



&#x20;     ./scripts/reset-demo.sh



\- \*\*Windows (PowerShell):\*\*



&#x20;     docker compose down -v

&#x20;     $env:SPRING\_PROFILES\_ACTIVE="availability-demo"

&#x20;     docker compose up --build -d



\## Stopping the Application



To stop the containers while keeping your local database data:



&#x20;   docker compose down



