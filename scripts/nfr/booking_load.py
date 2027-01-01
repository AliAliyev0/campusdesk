#!/usr/bin/env python3
"""NFR-2 check: response time of the reservation request under concurrent load.

Usage: python3 scripts/nfr/booking_load.py [base_url] [users] [requests]
Defaults: http://127.0.0.1:8080, 20 concurrent users, 400 requests.
Target (SRS NFR-2): 95 % of reservation requests answered within 2 s with 20 concurrent users.

Needs the availability-demo profile. The script creates a student account for each simulated
user, as the facilities office does, and signs in with it. Every request asks for a free slot
within the booking period and the daily quota, so every one must be stored (HTTP 201). The
script therefore ADDS accounts and reservations: use a throwaway database, and a fresh one
for each run.
Exit code: 0 when the target is met with no failed request, 1 when it is not,
2 when the test could not run.
Standard library only.
"""
import datetime
import http.cookiejar
import itertools
import json
import queue
import re
import statistics
import sys
import time
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor

OFFICE = ("facilities", "campusdesk-demo")
STUDENT_PASSWORD = "load-test-password"
QUOTA = 2
DAYS = 59  # from tomorrow, within the 60 days of the booking period

base = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8080"
users = int(sys.argv[2]) if len(sys.argv) > 2 else 20
total = int(sys.argv[3]) if len(sys.argv) > 3 else 400


class Session:
    """A signed-in browser: of a student, or of the office with panel="/admin"."""

    def __init__(self, username, password, panel=""):
        self.username = username
        self.panel = panel
        self.opener = urllib.request.build_opener(
            urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
        with self.opener.open(f"{base}{panel}/login", timeout=10) as response:
            token = re.search(r'name="_csrf"[^>]*value="([^"]+)"', response.read().decode())
        if token is None:
            raise ValueError("no CSRF token on the sign-in page")
        self.send_form(f"{panel}/login", {"username": username, "password": password, "_csrf": token[1]})
        self.session = self.get(f"/api{panel}/session")
        if self.session["username"] != username:
            raise ValueError(f"sign-in as {username} failed; is the availability-demo profile active?")

    def send_form(self, path, fields):
        self.opener.open(base + path, urllib.parse.urlencode(fields).encode(), timeout=10).close()

    def get(self, path):
        with self.opener.open(base + path, timeout=10) as response:
            return json.load(response)

    def post(self, path, body):
        request = urllib.request.Request(base + path, json.dumps(body).encode(), {
            "Content-Type": "application/json", self.session["csrfHeader"]: self.session["csrfToken"]})
        with self.opener.open(request, timeout=10) as response:
            return response.status, json.load(response)

    def book(self, room, seat, date, start, end):
        return self.post("/api/reservations",
                         {"roomId": room, "seat": seat, "date": date, "start": start, "end": end})[0] == 201


def create_student(office, number):
    """A new account with a password of its own, ready to book."""
    _, issued = office.post("/api/admin/students", {
        "studentNumber": number, "fullName": "Load Test", "email": f"load{number}@example.edu"})
    student = Session(number, issued["temporaryPassword"])
    student.send_form("/api/account/password", {
        "current": issued["temporaryPassword"], "password": STUDENT_PASSWORD, "_csrf": student.session["csrfToken"]})
    return student


def slots(places, usernames):
    """Free, non-overlapping one-hour slots: per student and date, no more than the quota."""
    hours = range(8, 22)
    for day in range(1, DAYS + 1):
        date = (datetime.date.today() + datetime.timedelta(days=day)).isoformat()
        free = ((room, seat, hour) for hour in hours for room, seat in places)
        taken = {username: set() for username in usernames}
        for room, seat, hour in free:
            username = next((name for name in usernames
                             if len(taken[name]) < QUOTA and hour not in taken[name]), None)
            if username:
                taken[username].add(hour)
                yield username, room, seat, date, f"{hour:02}:00", f"{hour + 1:02}:00"


def book(slot):
    username, *details = slot
    session = idle[username].get()  # one request at a time per session, like a real user
    started = time.perf_counter()
    try:
        ok = session.book(*details)
    except Exception:
        ok = False
    elapsed = time.perf_counter() - started
    idle[username].put(session)
    return elapsed, ok


try:
    office = Session(*OFFICE, panel="/admin")
    first = int(time.time()) * 100
    sessions = [create_student(office, str(first + i)) for i in range(users)]
    places = [(room["id"], seat) for room in sessions[0].get("/api/rooms") if room["open"]
              for seat in (range(1, room["seats"] + 1) if room["seats"] else [None])]
except (OSError, ValueError, KeyError) as error:
    print(f"Cannot run the load test on {base}: {error}", file=sys.stderr)
    sys.exit(2)
if not places:
    print("Cannot run the load test: no open rooms.", file=sys.stderr)
    sys.exit(2)

idle = {session.username: queue.Queue() for session in sessions}
for session in sessions:
    idle[session.username].put(session)
requests = list(itertools.islice(slots(places, list(idle)), total))
if len(requests) < total:
    print(f"Cannot run the load test: only {len(requests)} free slots in the booking period.", file=sys.stderr)
    sys.exit(2)

started = time.perf_counter()
with ThreadPoolExecutor(max_workers=users) as pool:
    results = list(pool.map(book, requests))
duration = time.perf_counter() - started

times = sorted(t for t, ok in results if ok)
errors = total - len(times)
print(f"users={users} requests={total} errors={errors} duration={duration:.1f}s throughput={total / duration:.0f} req/s")
if not times:
    print("NFR-2 FAIL: every request failed")
    sys.exit(1)
p95 = times[int(0.95 * len(times)) - 1]
print(f"p50={statistics.median(times) * 1000:.0f} ms  p95={p95 * 1000:.0f} ms  max={times[-1] * 1000:.0f} ms")
passed = errors == 0 and p95 <= 2.0
print("NFR-2 PASS" if passed else "NFR-2 FAIL")
sys.exit(0 if passed else 1)
