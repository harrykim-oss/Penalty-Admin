"""Robust entrypoint for the Playwright sidecar on Windows.

Reasons to prefer this over `uvicorn main:app --reload`:
- Sets the ProactorEventLoop policy *before* uvicorn starts, so Playwright's
  asyncio.subprocess_exec works (SelectorEventLoop raises NotImplementedError).
- Reload disabled: uvicorn's reload spawns a child process whose event-loop
  policy may not inherit our setting, which causes the same NotImplementedError
  to resurface even after fixing main.py.

Usage:
    python run.py
"""

import asyncio
import sys

if sys.platform == "win32":
    asyncio.set_event_loop_policy(asyncio.WindowsProactorEventLoopPolicy())

import uvicorn

if __name__ == "__main__":
    uvicorn.run("main:app", host="127.0.0.1", port=8001, reload=False, log_level="info")
