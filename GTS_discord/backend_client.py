import os
from typing import Any
import httpx


class BackendClient:
    """Async client used by the Discord bot to call GTS Flask internal endpoints."""

    def __init__(
        self,
        base_url: str | None = None,
        service_token: str | None = None,
        timeout: float = 10.0,
    ) -> None:
        self.base_url = (base_url or os.getenv("BACKEND_API_URL") or "http://app-backend:5000").rstrip("/")
        self.service_token = (
            service_token if service_token is not None else os.getenv("DISCORD_BOT_SERVICE_TOKEN", "")
        )
        self.timeout = timeout

    def _headers(self) -> dict[str, str]:
        headers = {"Content-Type": "application/json"}
        if self.service_token:
            headers["X-Bot-Service-Token"] = self.service_token
        return headers

    async def request(
        self,
        method: str,
        path: str,
        *,
        json: dict[str, Any] | None = None,
        params: dict[str, Any] | None = None,
        timeout: float | None = None,
    ) -> tuple[int, dict[str, Any]]:
        url = f"{self.base_url}{path}"
        req_timeout = timeout if timeout is not None else self.timeout
        try:
            async with httpx.AsyncClient(timeout=req_timeout) as client:
                resp = await client.request(
                    method,
                    url,
                    headers=self._headers(),
                    json=json,
                    params=params,
                )
        except httpx.HTTPError as exc:
            return 503, {"status": "unreachable", "msg": f"Backend unreachable ({url}): {exc}"}

        try:
            parsed = resp.json()
            payload = parsed if isinstance(parsed, dict) else {"data": parsed}
        except Exception:
            payload = {"raw": resp.text}
        return resp.status_code, payload

    async def health(self) -> tuple[int, dict[str, Any]]:
        return await self.request("GET", "/api/bot/health")

    async def process_due_blog_announcements(self) -> tuple[int, dict[str, Any]]:
        return await self.request("POST", "/api/bot/blog/process-due", timeout=35.0)

    async def get_guild_club(self, guild_id: int | str) -> tuple[int, dict[str, Any]]:
        return await self.request("GET", f"/api/bot/guilds/{guild_id}")

    async def sync_guild_structure(
        self, guild_id: int | str, config_updates: dict[str, Any]
    ) -> tuple[int, dict[str, Any]]:
        return await self.request(
            "POST",
            f"/api/bot/guilds/{guild_id}/sync-structure",
            json={"config_updates": config_updates},
        )

    async def resolve_linked_members(
        self, guild_id: int | str, discord_user_ids: list[str]
    ) -> tuple[int, dict[str, Any]]:
        return await self.request(
            "POST",
            f"/api/bot/guilds/{guild_id}/linked-members",
            json={"discord_user_ids": [str(x) for x in discord_user_ids]},
        )

    async def link_club_to_guild(
        self, guild_id: int | str, discord_user_id: int | str, club_slug_or_id: str
    ) -> tuple[int, dict[str, Any]]:
        return await self.request(
            "POST",
            f"/api/bot/guilds/{guild_id}/link",
            json={
                "discord_user_id": str(discord_user_id),
                "club_slug_or_id": club_slug_or_id,
            },
        )

    async def list_guild_games(self, guild_id: int | str) -> tuple[int, dict[str, Any]]:
        return await self.request("GET", f"/api/bot/guilds/{guild_id}/games")

    async def get_guild_game_options(
        self, guild_id: int | str, discord_user_id: int | str | None = None
    ) -> tuple[int, dict[str, Any]]:
        params: dict[str, Any] = {}
        if discord_user_id is not None:
            params["discord_user_id"] = str(discord_user_id)
        return await self.request(
            "GET", f"/api/bot/guilds/{guild_id}/game-options", params=params
        )

    async def create_guild_game(
        self,
        guild_id: int | str,
        *,
        discord_user_id: int | str,
        system: str,
        format_type: str,
        points: int | None = None,
        start_time: str | None = None,
        duration_minutes: int = 180,
        description: str | None = None,
        required_table_type: str | None = None,
        is_virtual: bool = False,
        army: str | None = None,
        army_list_id: str | None = None,
        is_open_list: bool = False,
    ) -> tuple[int, dict[str, Any]]:
        payload: dict[str, Any] = {
            "discord_user_id": str(discord_user_id),
            "system": system,
            "format_type": format_type,
            "points": points,
            "start_time": start_time,
            "duration_minutes": duration_minutes,
            "description": description,
            "is_virtual": is_virtual,
            "is_open_list": is_open_list,
        }
        if required_table_type:
            payload["required_table_type"] = required_table_type
        if army:
            payload["army"] = army
        if army_list_id:
            payload["army_list_id"] = army_list_id
        return await self.request(
            "POST",
            f"/api/bot/guilds/{guild_id}/games",
            json=payload,
        )

    async def toggle_game_join(
        self, game_id: str, discord_user_id: int | str
    ) -> tuple[int, dict[str, Any]]:
        return await self.request(
            "POST",
            f"/api/bot/games/{game_id}/toggle-join",
            json={"discord_user_id": str(discord_user_id)},
        )

    async def list_guild_events(self, guild_id: int | str) -> tuple[int, dict[str, Any]]:
        return await self.request("GET", f"/api/bot/guilds/{guild_id}/events")

    async def toggle_event_attend(
        self, event_id: str, discord_user_id: int | str
    ) -> tuple[int, dict[str, Any]]:
        return await self.request(
            "POST",
            f"/api/bot/events/{event_id}/toggle-attend",
            json={"discord_user_id": str(discord_user_id)},
        )

    async def get_table_availability(
        self,
        guild_id: int | str,
        *,
        start_time: str | None = None,
        duration_minutes: int = 180,
        category: str | None = None,
    ) -> tuple[int, dict[str, Any]]:
        params: dict[str, Any] = {"duration_minutes": duration_minutes}
        if start_time:
            params["start_time"] = start_time
        if category:
            params["category"] = category
        return await self.request(
            "GET", f"/api/bot/guilds/{guild_id}/tables/availability", params=params
        )

    async def submit_match_score(
        self,
        match_id: str,
        discord_user_id: int | str,
        my_score: int,
        opponent_score: int,
    ) -> tuple[int, dict[str, Any]]:
        return await self.request(
            "POST",
            f"/api/bot/tournaments/matches/{match_id}/hand-in",
            json={
                "discord_user_id": str(discord_user_id),
                "my_score": my_score,
                "opponent_score": opponent_score,
            },
        )

    async def notify_discord_hook(self, event_type: str, data: dict[str, Any]) -> None:
        try:
            await self.request(
                "POST",
                "/api/bot/events/discord-hook",
                json={"event_type": event_type, "data": data},
            )
        except Exception:
            # Webhook telemetry back to backend should never crash bot listeners
            pass
