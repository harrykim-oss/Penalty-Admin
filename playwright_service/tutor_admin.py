"""Playwright operations against tutor-admin.qanda.ai/admin/tutors/{id}.

Selectors are intentionally robust (multi-strategy + text-based fallbacks)
because the real DOM hasn't been pinned yet. If a strategy breaks, dump the
page via /debug/dump and inspect the HTML in playwright_service/dumps/.

Domain rules supplied by the operator (Harry):
- Status change: tutorStatus (1:1) toggle → ACTIVE / INACTIVE / PENDING / BANNED.
  After choosing, scroll to bottom and click `Submit`, then `Yes` on confirm.
- Send message: message bubble icon next to phoneNumber → modal → input → send.
  SMS is dispatched immediately upon send.
"""

from __future__ import annotations

import asyncio
import logging
import os
from pathlib import Path
from typing import Any, Optional

from playwright.async_api import (
    Locator,
    Page,
    TimeoutError as PlaywrightTimeout,
    async_playwright,
)

log = logging.getLogger("tutor_admin")


def _browser_data_dir() -> Path:
    raw = os.getenv("BROWSER_DATA_DIR", "../../book_audit/browser_data")
    p = Path(raw)
    if not p.is_absolute():
        p = (Path(__file__).parent / p).resolve()
    return p


def _admin_base() -> str:
    return os.getenv("ADMIN_BASE_URL", "https://tutor-admin.qanda.ai").rstrip("/")


def _headless() -> bool:
    return os.getenv("PLAYWRIGHT_HEADLESS", "false").lower() == "true"


def _tutor_url(admin_tutor_id: str) -> str:
    return f"{_admin_base()}/admin/tutors/{admin_tutor_id}"


async def _open_context(playwright):
    user_data_dir = _browser_data_dir()
    user_data_dir.mkdir(parents=True, exist_ok=True)
    return await playwright.chromium.launch_persistent_context(
        user_data_dir=str(user_data_dir),
        headless=_headless(),
        viewport={"width": 1440, "height": 900},
        locale="ko-KR",
    )


# ----- helpers -----


def _is_login_url(url: str) -> bool:
    u = url.lower()
    return any(s in u for s in ("/login", "/signin", "/auth", "accounts.google", "oauth"))


def _same_route(url1: str, url2: str) -> bool:
    from urllib.parse import urlparse
    p1, p2 = urlparse(url1), urlparse(url2)
    return (p1.netloc, p1.path.rstrip("/")) == (p2.netloc, p2.path.rstrip("/"))


async def _is_authenticated(page: Page) -> bool:
    """Heuristic: detect 401 toast or visible Login button on the admin app."""
    try:
        if await page.get_by_text("not authenticated", exact=False).count() > 0:
            return False
        if await page.get_by_role("button", name="Login", exact=False).count() > 0:
            return False
        if await page.get_by_role("link", name="Login", exact=False).count() > 0:
            return False
    except Exception:
        pass
    return True


async def _wait_until_authenticated(page: Page, deadline_seconds: int = 300) -> None:
    """If the page looks unauthenticated, poll until the user logs in."""
    if not _is_login_url(page.url) and await _is_authenticated(page):
        return
    log.info("auth needed (url=%s) — waiting up to %ds for user", page.url, deadline_seconds)
    elapsed = 0.0
    step = 2.5
    while elapsed < deadline_seconds:
        await asyncio.sleep(step)
        elapsed += step
        if not _is_login_url(page.url) and await _is_authenticated(page):
            log.info("auth complete (url=%s)", page.url)
            try:
                await page.wait_for_load_state("networkidle", timeout=10000)
            except PlaywrightTimeout:
                pass
            return
    raise RuntimeError("login timeout: not authenticated after 5 minutes")


async def _navigate_authenticated(page: Page, url: str) -> None:
    """Goto url, wait for auth (login modal), and re-navigate if landed elsewhere."""
    await page.goto(url)
    try:
        await page.wait_for_load_state("networkidle", timeout=15000)
    except PlaywrightTimeout:
        await page.wait_for_load_state("domcontentloaded")

    await _wait_until_authenticated(page)

    # After auth, the SPA may have us on `/` (because the original 401 redirected).
    # Force-navigate to the requested url so the operation has the right page.
    if not _same_route(page.url, url):
        await page.goto(url)
        try:
            await page.wait_for_load_state("networkidle", timeout=15000)
        except PlaywrightTimeout:
            await page.wait_for_load_state("domcontentloaded")


# Kept for backwards-compat callers; behaves like _navigate_authenticated minus the goto.
async def _wait_loaded(page: Page) -> None:
    try:
        await page.wait_for_load_state("networkidle", timeout=15000)
    except PlaywrightTimeout:
        await page.wait_for_load_state("domcontentloaded")
    await _wait_until_authenticated(page)


async def _row_for_label(page: Page, label_substring: str) -> Locator:
    """Return the closest row/section element that contains `label_substring`.

    Tries common admin layouts: ant Form item / table row / generic section.
    """
    return page.locator(
        f"xpath=//*[contains(normalize-space(.), '{label_substring}')]"
        f"/ancestor::*[self::tr or self::div or self::li or self::section][1]"
    ).first


async def _click_first(*locators: Locator, timeout: int = 4000) -> bool:
    """Try each locator in order; click the first that's visible and enabled."""
    for loc in locators:
        try:
            if await loc.count() == 0:
                continue
            await loc.first.wait_for(state="visible", timeout=timeout)
            await loc.first.click()
            return True
        except PlaywrightTimeout:
            continue
        except Exception:
            continue
    return False


# ----- Operations -----


async def fetch_info(admin_tutor_id: str) -> dict[str, Any]:
    """Visit the tutor page and return basic info (title + observed status text)."""
    async with async_playwright() as p:
        ctx = await _open_context(p)
        try:
            page = await ctx.new_page()
            await _navigate_authenticated(page, _tutor_url(admin_tutor_id))
            title = await page.title()
            status_text = ""
            try:
                row = await _row_for_label(page, "tutorStatus")
                status_text = (await row.inner_text())[:300]
            except Exception:
                pass
            return {"title": title, "url": page.url, "status_block_excerpt": status_text}
        finally:
            await ctx.close()


async def change_status(admin_tutor_id: str, new_status: str) -> dict[str, Any]:
    """Open tutor detail → set tutorStatus (1:1) to new_status → Submit → Yes."""
    if new_status not in {"ACTIVE", "INACTIVE", "PENDING", "BANNED"}:
        raise ValueError(f"unknown status: {new_status}")

    async with async_playwright() as p:
        ctx = await _open_context(p)
        try:
            page = await ctx.new_page()
            await _navigate_authenticated(page, _tutor_url(admin_tutor_id))

            # tutorStatus (1:1) is an ant-select with name=tutorStatus / id=tutorStatus.
            select = page.locator("div.ant-select[name='tutorStatus']").first
            await select.scroll_into_view_if_needed()
            current = (
                (await select.locator(".ant-select-selection-item").first.get_attribute("title"))
                or ""
            ).strip()
            if current == new_status:
                log.info("status already %s — skipping click", new_status)
            else:
                await select.click()
                # Dropdown panel is portal-mounted to body; pick the option by title.
                await page.locator(
                    f".ant-select-item-option[title='{new_status}']"
                ).first.click()

            # Submit (data-testid is stable).
            await page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
            await page.locator("button[data-testid='submit-button']").first.click()

            # Confirm popup (Ant Popconfirm) — click Yes.
            yes = page.locator(
                ".ant-popover-inner-content button.ant-btn-primary, "
                ".ant-popover-inner-content button:has-text('Yes'), "
                ".ant-modal-confirm-btns button.ant-btn-primary, "
                ".ant-modal-confirm-btns button:has-text('Yes')"
            ).first
            try:
                await yes.wait_for(state="visible", timeout=8000)
                await yes.click()
            except PlaywrightTimeout:
                # Some flows skip the confirm and submit immediately.
                log.warning("Yes confirm not seen within 8s — assuming auto-submit")

            # Best-effort: wait for a toast / navigation as confirmation.
            try:
                await page.wait_for_selector(
                    ".ant-message-notice, .ant-notification, .Toastify__toast", timeout=8000
                )
            except PlaywrightTimeout:
                pass

            return {"applied": True, "new_status": new_status, "url": page.url}
        finally:
            await ctx.close()


async def send_message(admin_tutor_id: str, content: str) -> dict[str, Any]:
    """Open tutor detail → click `aria-label=message` icon next to phoneNumber → fill → send."""
    async with async_playwright() as p:
        ctx = await _open_context(p)
        try:
            page = await ctx.new_page()
            await _navigate_authenticated(page, _tutor_url(admin_tutor_id))

            # Scope to the phoneNumber row, click the message-icon button.
            phone_row = page.locator(
                "div.ant-row.ant-form-item:has(label[for='phoneNumber'])"
            ).first
            await phone_row.scroll_into_view_if_needed()
            await phone_row.locator("button:has(.anticon-message)").first.click()

            # The modal that opens contains a textarea for the message body.
            textarea = page.locator(".ant-modal textarea").first
            await textarea.wait_for(state="visible", timeout=8000)
            await textarea.fill(content)

            # First-stage send button inside the message modal.
            send_btn = page.locator(
                ".ant-modal-footer button.ant-btn-primary, "
                ".ant-modal button.ant-btn-primary"
            ).first
            await send_btn.click()

            # Second-stage confirm: "Are you sure to send a message with this content?" → Yes.
            yes = page.locator(
                ".ant-modal-confirm-btns button.ant-btn-primary, "
                ".ant-modal-confirm-btns button:has-text('Yes'), "
                ".ant-popover-inner-content button.ant-btn-primary, "
                ".ant-popover-inner-content button:has-text('Yes')"
            ).first
            try:
                await yes.wait_for(state="visible", timeout=8000)
                await yes.click()
            except PlaywrightTimeout:
                # Fallback: any visible Yes button on the page.
                fallback = page.get_by_role("button", name="Yes", exact=True).last
                try:
                    await fallback.wait_for(state="visible", timeout=4000)
                    await fallback.click()
                except PlaywrightTimeout:
                    log.warning("send confirm 'Yes' not seen within 12s — assuming no confirm step")

            # Best-effort confirmation signal.
            try:
                await page.wait_for_selector(
                    ".ant-message-notice, .ant-notification, .Toastify__toast", timeout=8000
                )
            except PlaywrightTimeout:
                pass

            return {"sent": True, "length": len(content), "url": page.url}
        finally:
            await ctx.close()


# ----- debug -----


async def dump_page(admin_tutor_id: str) -> dict[str, Any]:
    """Save the tutor page HTML + a screenshot for selector inspection."""
    dump_dir = Path(__file__).parent / "dumps"
    dump_dir.mkdir(exist_ok=True)
    async with async_playwright() as p:
        ctx = await _open_context(p)
        try:
            page = await ctx.new_page()
            await _navigate_authenticated(page, _tutor_url(admin_tutor_id))
            html_path = dump_dir / f"{admin_tutor_id}.html"
            png_path = dump_dir / f"{admin_tutor_id}.png"
            html = await page.content()
            html_path.write_text(html, encoding="utf-8")
            await page.screenshot(path=str(png_path), full_page=True)
            return {
                "html": str(html_path),
                "png": str(png_path),
                "url": page.url,
                "title": await page.title(),
            }
        finally:
            await ctx.close()
