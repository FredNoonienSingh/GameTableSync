"""Unit tests for the GitHub Issues bug-reporting service (strictly mocked HTTP)."""

from unittest.mock import MagicMock, patch
import requests

from models.enums import BugReportCategory, BugReportSeverity, BugReportSource, BugReportType
from services.github_issues import create_github_issue


def _sample_kwargs(**overrides):
    base = {
        "report_id": "11111111-2222-3333-4444-555555555555",
        "title": "Table picker clips on narrow phones",
        "description": "When opening the table selector on iPhone SE the confirm button overflows.",
        "steps_to_reproduce": "1. Open club page\n2. Tap book table",
        "source": BugReportSource.STORE_SETTINGS.value,
        "category": BugReportCategory.MOBILE.value,
        "severity": BugReportSeverity.HIGH.value,
        "reporter_username": "StoreBoss",
        "reporter_id": "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
        "reporter_role": "Store Owner",
        "club_name": "Dice Citadel",
        "club_slug": "dice-citadel",
        "page_url": "https://app.gametablesync.com/de/club",
        "client_meta": {"locale": "de", "viewport": "375x667", "platform": "mobile-web"},
    }
    base.update(overrides)
    return base


def test_demo_instance_never_calls_github(monkeypatch):
    monkeypatch.setenv("IS_DEMO_INSTANCE", "true")
    monkeypatch.setenv("GITHUB_BUG_REPORT_TOKEN", "dummy-token-value")

    with patch("services.github_issues.requests.post") as mock_post:
        num, url, status = create_github_issue(**_sample_kwargs())

    assert (num, url, status) == (None, None, "demo_skipped")
    mock_post.assert_not_called()


def test_missing_token_returns_not_configured(monkeypatch):
    monkeypatch.setenv("IS_DEMO_INSTANCE", "false")
    monkeypatch.delenv("GITHUB_BUG_REPORT_TOKEN", raising=False)

    with patch("services.github_issues.requests.post") as mock_post:
        num, url, status = create_github_issue(**_sample_kwargs())

    assert (num, url, status) == (None, None, "not_configured")
    mock_post.assert_not_called()


def test_successful_github_issue_creation_and_payload(monkeypatch):
    monkeypatch.setenv("IS_DEMO_INSTANCE", "false")
    monkeypatch.setenv("GITHUB_BUG_REPORT_TOKEN", "fake-ci-token")
    monkeypatch.setenv("GITHUB_BUG_REPORT_REPO", "FredNoonienSingh/GameTableSync")

    mock_resp = MagicMock()
    mock_resp.status_code = 201
    mock_resp.json.return_value = {
        "number": 42,
        "html_url": "https://github.com/FredNoonienSingh/GameTableSync/issues/42",
    }

    with patch("services.github_issues.requests.post", return_value=mock_resp) as mock_post:
        num, url, status = create_github_issue(**_sample_kwargs())

    assert status == "created"
    assert num == 42
    assert url == "https://github.com/FredNoonienSingh/GameTableSync/issues/42"

    called_url = mock_post.call_args.args[0]
    called_headers = mock_post.call_args.kwargs["headers"]
    called_json = mock_post.call_args.kwargs["json"]

    assert called_url == "https://api.github.com/repos/FredNoonienSingh/GameTableSync/issues"
    assert called_headers["Authorization"] == "Bearer fake-ci-token"
    assert called_json["title"].startswith("[Bug][Store]")
    assert "Dice Citadel" in called_json["body"]
    assert "StoreBoss" in called_json["body"]
    assert "bug" in called_json["labels"]
    assert "store-owner-report" in called_json["labels"]
    assert "severity:high" in called_json["labels"]
    assert "area:mobile" in called_json["labels"]


def test_422_label_rejection_retries_without_labels(monkeypatch):
    monkeypatch.setenv("IS_DEMO_INSTANCE", "false")
    monkeypatch.setenv("GITHUB_BUG_REPORT_TOKEN", "fake-ci-token")

    resp_422 = MagicMock(status_code=422)
    resp_201 = MagicMock(status_code=201)
    resp_201.json.return_value = {
        "number": 99,
        "html_url": "https://github.com/FredNoonienSingh/GameTableSync/issues/99",
    }

    with patch(
        "services.github_issues.requests.post", side_effect=[resp_422, resp_201]
    ) as mock_post:
        num, url, status = create_github_issue(**_sample_kwargs())

    assert (num, status) == (99, "created")
    assert mock_post.call_count == 2
    assert "labels" not in mock_post.call_args_list[1].kwargs["json"]


def test_network_error_returns_failed_gracefully(monkeypatch):
    monkeypatch.setenv("IS_DEMO_INSTANCE", "false")
    monkeypatch.setenv("GITHUB_BUG_REPORT_TOKEN", "fake-ci-token")

    with patch(
        "services.github_issues.requests.post",
        side_effect=requests.ConnectionError("timeout"),
    ):
        num, url, status = create_github_issue(**_sample_kwargs())

    assert (num, url, status) == (None, None, "failed")


def test_feature_request_uses_feature_prefix_and_enhancement_labels(monkeypatch):
    monkeypatch.setenv("IS_DEMO_INSTANCE", "false")
    monkeypatch.setenv("GITHUB_BUG_REPORT_TOKEN", "fake-ci-token")

    mock_resp = MagicMock(status_code=201)
    mock_resp.json.return_value = {
        "number": 108,
        "html_url": "https://github.com/FredNoonienSingh/GameTableSync/issues/108",
    }

    with patch("services.github_issues.requests.post", return_value=mock_resp) as mock_post:
        num, url, status = create_github_issue(
            **_sample_kwargs(
                report_type=BugReportType.FEATURE.value,
                title="Add dark OLED contrast preset",
                description="Store tablets in dim rooms would benefit from a pure black OLED mode.",
            )
        )

    assert (num, status) == (108, "created")
    sent_json = mock_post.call_args.kwargs["json"]
    assert sent_json["title"].startswith("[Feature][Store]")
    assert "## Feature Request" in sent_json["body"]
    assert "enhancement" in sent_json["labels"]
    assert "feature-request" in sent_json["labels"]
    assert "bug" not in sent_json["labels"]
