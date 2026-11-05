> **Summarized in docs/handbook/13-deployment-and-operations.md §8.**

# Capacity baseline (one server process)

Measured on 16 Oct 2026 with `scripts/loadtest.mjs` (zero dependencies). This closes the "Capacity planning" item in the re-audit (07). Re-run it after a change to the server, the build or the host:

```
node scripts/loadtest.mjs --build --duration 20 --json reports/loadtest.json
```

The script builds a production site into `.out-loadtest` (and removes it afterwards). It starts `server/server.mjs` in production mode on a free loopback port, with a throwaway `DATA_DIR`, random secrets and `TRUST_PROXY=1`. Each simulated visitor sends its own `X-Forwarded-For`, as it would behind nginx, so per-IP limits behave as they would for many visitors. Nothing real is touched.

## Conditions

| Item | Value |
|---|---|
| Machine | Windows 11 (10.0.26100), Intel Core Ultra 5 125U laptop, 14 logical CPUs, 15.5 GB RAM (0.6 GB free) |
| Runtime | Node 24.21.0, one server process (as deployed: `replicas: 1`) |
| Load before the run | CPU 16 % busy. Other work on the machine had finished. |
| Client | The load generator ran on the same machine, so it competes with the server for CPU. Treat these numbers as a lower bound for a dedicated host. |
| Site | Production build, 41 pages from the sitemap, served pre-compressed (Brotli) |
| Duration | 20 s per scenario. The lead run ended after 5 s because its 1,500 prepared proofs were used up. |

## Results

| Scenario | Request | Concurrency | Requests | Throughput | p50 | p95 | p99 | Max | Errors |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Static pages | `GET` page (`br`) | 16 | 12,407 | **620 rps** | 24 ms | 41 ms | 62 ms | 197 ms | 0 |
| Lead submit | `GET /api/pow` | 16 | 1,516 | 303 rps | 25 ms | 48 ms | 112 ms | 137 ms | 0 |
| Lead submit | `POST /api/leads` (valid proof) | 16 | 1,500 | **300 rps** | 23 ms | 45 ms | 82 ms | 141 ms | 0 |
| Admin sign-in | `GET /admin/login` | 4 | 445 | 22 rps | 1.6 ms | 4.9 ms | 15 ms | 20 ms | 0 |
| Admin sign-in | `POST /admin/login` (scrypt) | 4 | 445 | **22 rps** | 152 ms | 354 ms | 501 ms | 579 ms | 0 |

There were no errors and no 429 responses. CPU was 52 % busy during the static run, 37 % during the lead run and 41 % during the admin run.

## What this means

- **The public site has plenty of headroom.** 620 pages per second on a laptop that shares its CPU with the client is far above any traffic a practice site sees. Static pages are not the constraint.
- **Leads.** About 300 accepted submissions per second, with each proof checked and each lead written to SQLite. The RUNBOOK SLO (`/api/leads` p95 under 500 ms) holds with a wide margin: p95 was 45 ms. In real use the per-IP limit (`LEADS_RATE_MAX`, default 8 per window) is reached long before the server is. The proof of work is solved on the visitor's device. The script solved the 16-bit proofs beforehand, in worker threads, and that time is not counted.
- **Admin sign-in is CPU-bound by design.** Each attempt runs scrypt. At 4 concurrent sign-ins it handled about 22 per second, with p95 354 ms. That is ample for a small editor team. The per-IP and per-account limits (20 and 10 per 15 minutes) stop brute-force attempts well below this rate.
- **The scaling limit is architectural, not throughput.** One replica stays (RUNBOOK §1). Scaling out needs the work listed there (limits and locks in the database, PostgreSQL, object storage), not a faster host.

## Caveats

- This is one contended laptop run, not a dedicated server. On a quiet Linux host expect higher numbers, so re-measure there before setting alerts on throughput.
- Admin publish (a full site build, 5 to 60 s depending on load) is not part of the test. Only one publish runs at a time (publish lock).
- Raw results for this run are in `reports/loadtest.json`. That file is generated and git-ignored.
