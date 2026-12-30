"""GitHub Issues integration for in-app bug reports and feature requests.

Reads credentials strictly from environment variables (.env):
- GITHUB_BUG_REPORT_TOKEN: Fine-grained PAT with `Issues: Read and write` on target repo
- GITHUB_BUG_REPORT_REPO:  Target repository in `owner/repo` format
                           (default: FredNoonienSingh/GameTableSync)
"""

import logging
import os
from typing import Optional, Tuple

import requests

from models.enums import BugReportSource, BugReportType

logger = logging.getLogger("gts.github_issues")

DEFAULT_GITHUB_REPO = "FredNoonienSingh/GameTableSync"
GITHUB_API_VERSION = "2022-11-28"


def _escape_table_cell(value: Optional[str]) -> str:
    if not value:
        return "—"
    return str(value).replace("|", "\\|").replace("\r", " ").replace("\n", " ").strip()[:240]


def _build_issue_body(
    *,
    report_id: str,
    report_type: str,
    description: str,
    steps_to_reproduce: Optional[str],
    source: str,
    category: str,
    severity: str,
    reporter_username: str,
    reporter_id: str,
    reporter_role: str,
    club_name: Optional[str],
    club_slug: Optional[str],
    page_url: Optional[str],
    client_meta: dict,
) -> str:
    is_feature = report_type == BugReportType.FEATURE.value
    source_label = (
        "Store Owner Settings"
        if source == BugReportSource.STORE_SETTINGS.value
        else "User Account Settings"
    )
    meta = client_meta if isinstance(client_meta, dict) else {}
    git_hash = os.getenv("GIT_COMMIT_HASH", "unknown")

    lines = [
        "## Feature Request" if is_feature else "## Bug Description",
        "",
        description.strip(),
        "",
    ]

    if steps_to_reproduce and steps_to_reproduce.strip():
        lines.extend(
            [
                "## Use Case & Expected Benefit" if is_feature else "## Steps to Reproduce",
                "",
                steps_to_reproduce.strip(),
                "",
            ]
        )

    lines.extend(
        [
            "## Diagnostics & Context",
            "",
            "| Field | Value |",
            "| --- | --- |",
            f"| Report ID | `{_escape_table_cell(report_id)}` |",
            f"| Type | `{'feature' if is_feature else 'bug'}` |",
            f"| Source | {_escape_table_cell(source_label)} |",
            f"| Category | `{_escape_table_cell(category)}` |",
        ]
    )

    if not is_feature:
        lines.append(f"| Severity | `{_escape_table_cell(severity)}` |")

    lines.extend(
        [
            f"| Reporter | {_escape_table_cell(reporter_username)} (`{_escape_table_cell(reporter_id)}`) |",
            f"| Reporter Role | {_escape_table_cell(reporter_role)} |",
        ]
    )

    if club_name:
        club_display = f"{club_name} (`/{club_slug}`)" if club_slug else club_name
        lines.append(f"| Club / Store | {_escape_table_cell(club_display)} |")

    if page_url:
        lines.append(f"| Page URL | {_escape_table_cell(page_url)} |")

    if meta.get("locale"):
        lines.append(f"| Locale | `{_escape_table_cell(meta.get('locale'))}` |")
    if meta.get("viewport"):
        lines.append(f"| Viewport | `{_escape_table_cell(meta.get('viewport'))}` |")
    if meta.get("platform"):
        lines.append(f"| Platform | `{_escape_table_cell(meta.get('platform'))}` |")
    if meta.get("user_agent"):
        lines.append(f"| User Agent | `{_escape_table_cell(meta.get('user_agent'))}` |")

    lines.append(f"| Backend Build | `{_escape_table_cell(git_hash)}` |")
    lines.append("")
    lines.append("_Submitted automatically via GameTableSync in-app feedback form._")

    return "\n".join(lines)


def create_github_issue(
    *,
    report_id: str,
    title: str,
    description: str,
    steps_to_reproduce: Optional[str],
    source: str,
    category: str,
    severity: str,
    reporter_username: str,
    reporter_id: str,
    reporter_role: str,
    report_type: str = BugReportType.BUG.value,
    club_name: Optional[str] = None,
    club_slug: Optional[str] = None,
    page_url: Optional[str] = None,
    client_meta: Optional[dict] = None,
) -> Tuple[Optional[int], Optional[str], str]:
    """Create a GitHub issue for a saved BugReport or Feature Request.

    Returns:
        (issue_number, issue_url, sync_status)
        sync_status is one of: 'created', 'demo_skipped', 'not_configured', 'failed'
    """
    if os.getenv("IS_DEMO_INSTANCE", "false").strip().lower() == "true":
        return None, None, "demo_skipped"

    token = os.getenv("GITHUB_BUG_REPORT_TOKEN", "").strip()
    if not token:
        return None, None, "not_configured"

    repo = os.getenv("GITHUB_BUG_REPORT_REPO", DEFAULT_GITHUB_REPO).strip() or DEFAULT_GITHUB_REPO
    if "/" not in repo:
        logger.error("Invalid GITHUB_BUG_REPORT_REPO format (expected owner/repo).")
        return None, None, "failed"

    is_feature = report_type == BugReportType.FEATURE.value
    type_tag = "Feature" if is_feature else "Bug"
    source_tag = "Store" if source == BugReportSource.STORE_SETTINGS.value else "User"
    issue_title = f"[{type_tag}][{source_tag}] {title.strip()}"[:220]
    issue_body = _build_issue_body(
        report_id=report_id,
        report_type=report_type,
        description=description,
        steps_to_reproduce=steps_to_reproduce,
        source=source,
        category=category,
        severity=severity,
        reporter_username=reporter_username,
        reporter_id=reporter_id,
        reporter_role=reporter_role,
        club_name=club_name,
        club_slug=club_slug,
        page_url=page_url,
        client_meta=client_meta or {},
    )

    source_label = (
        "store-owner-report"
        if source == BugReportSource.STORE_SETTINGS.value
        else "user-report"
    )
    if is_feature:
        labels = ["enhancement", "feature-request", source_label, f"area:{category}"]
    else:
        labels = ["bug", source_label, f"severity:{severity}", f"area:{category}"]

    api_url = f"https://api.github.com/repos/{repo}/issues"
    headers = {
        "Authorization": f"Bearer {token}",
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": GITHUB_API_VERSION,
        "User-Agent": "GameTableSync-Feedback",
    }

    try:
        resp = requests.post(
            api_url,
            headers=headers,
            json={"title": issue_title, "body": issue_body, "labels": labels},
            timeout=8,
        )
        # If repository rejects new/unknown labels (422), retry cleanly without labels
        if resp.status_code == 422:
            resp = requests.post(
                api_url,
                headers=headers,
                json={"title": issue_title, "body": issue_body},
                timeout=8,
            )

        if resp.status_code in (200, 201):
            payload = resp.json()
            return payload.get("number"), payload.get("html_url"), "created"

        logger.warning(
            "GitHub Issue creation failed with HTTP %s for report %s",
            resp.status_code,
            report_id,
        )
        return None, None, "failed"
    except requests.RequestException as exc:
        logger.warning("GitHub Issue network error for report %s: %s", report_id, exc)
        return None, None, "failed"
