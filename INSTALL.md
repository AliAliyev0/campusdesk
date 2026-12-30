# CampusDesk Installation & Demo Setup Guide

This guide walks through setting up CampusDesk locally from scratch using Docker Compose, loading synthetic demo data, and resetting the environment.

## Prerequisites

- **Git**

- **Docker Desktop** (with Docker Compose v2)

### Windows Additional Notes

Docker Desktop on Windows requires **Virtual Machine Platform** and **WSL 2**. If Docker Desktop shows an error on startup:

1. Open **PowerShell as Administrator** and enable Virtual Machine Platform:

```powershell
      Enable-WindowsOptionalFeature -Online -FeatureName VirtualMachinePlatform
```

  Restart your computer when prompted.

2. If Docker Desktop reports that WSL is not installed, run in Administrator PowerShell:

```powershell
      wsl --install
```

  Restart your computer once WSL installation finishes, then open Docker Desktop and wait until the bottom-left indicator shows **Engine running**.

---

## Quick Start (with Demo Data)

1. **Clone the repository:**

```bash
            git clone [https://github.com/AliAliyev0/campusdesk.git](https://github.com/AliAliyev0/campusdesk.git)

      cd campusdesk
```

2. **Start the application with the `availability-demo` profile:**

  - **macOS / Linux / Git Bash:**

```bash
        SPRING_PROFILES_ACTIVE=availability-demo docker compose up --build -d
```

  - **Windows (PowerShell):**

```powershell
        $env:SPRING_PROFILES_ACTIVE="availability-demo"

        docker compose up --build -d
```

  *(The first run may take 2–5 minutes while Maven dependencies and container images are downloaded and built.)*

3. **Verify the application health:**

  - **macOS / Linux:**

```bash
        curl --fail --retry 20 --retry-delay 2 --retry-all-errors http://localhost:8080/actuator/health
```

  - **Windows (PowerShell):**

```powershell
        curl.exe http://localhost:8080/actuator/health
```

  Expected response: `{"status":"UP"}`

4. **Open CampusDesk in your browser:**

  Navigate to [http://localhost:8080](http://localhost:8080).

---

## Demo Accounts (Synthetic Data)

When started with `SPRING_PROFILES_ACTIVE=availability-demo`, CampusDesk automatically seeds sample rooms, reservations, and synthetic accounts (when the database is empty):

| Username | Role | Password |

|---|---|---|

| `aylin` | Student | `campusdesk-demo` |

| `mehmet` | Student | `campusdesk-demo` |

| `facilities` | Admin | `campusdesk-demo` |

---

## Resetting the Demo Environment

To wipe all local demo data and start fresh with clean synthetic data:

- **macOS / Linux / Git Bash:**

```bash
     ./scripts/reset-demo.sh
```

- **Windows (PowerShell):**

```powershell
     docker compose down -v

     $env:SPRING_PROFILES_ACTIVE="availability-demo"

     docker compose up --build -d
```

## Stopping the Application

To stop the containers while keeping your local database data:

```bash
   docker compose down
```
   
> **Note on Demo Data:** All rooms, accounts, and reservations loaded by the demo profile are **synthetic (fake) data** intended strictly for local testing and demonstrations. Do not use real personal information.

---

## Making Your First Reservation

1. Open [http://localhost:8080](http://localhost:8080) and sign in with a student demo account (e.g., `aylin` / `campusdesk-demo`).
2. Browse the available study rooms and choose an open date and time slot.
3. 3. Click **Book** to submit your reservation.
4. Check your reservations list to confirm the booking appears with its status.

---

## Troubleshooting

- **Port 8080 is already in use:**
  Another service is listening on port `8080`. Stop that service or run CampusDesk on a different port by setting `APP_PORT`:

```bash
APP_PORT=8081 SPRING_PROFILES_ACTIVE=availability-demo docker compose up --build -d
```

On Windows (PowerShell):
```powershell
$env:APP_PORT="8081"
$env:SPRING_PROFILES_ACTIVE="availability-demo"
docker compose up --build -d
```
Once started, open CampusDesk at [http://localhost:8081](http://localhost:8081).

- **Docker is not running:**
If you see an error like `Cannot connect to the Docker daemon` or `pipe/docker_engine`, open **Docker Desktop** and wait until the status indicator says **Engine running**, then run the `docker compose` command again.

- **No demo data / demo profile missing:**
If the app starts with empty rooms or demo accounts do not work, make sure you started it with `SPRING_PROFILES_ACTIVE=availability-demo`. Since demo data is only seeded when the database is empty, you can reset the local volume and restart:
```bash
docker compose down -v
SPRING_PROFILES_ACTIVE=availability-demo docker compose up --build -d
```







