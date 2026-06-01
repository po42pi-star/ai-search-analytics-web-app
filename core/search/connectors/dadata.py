import logging

from core.config.settings import Settings
from core.search.schemas import SearchFilters
from core.search.scoring import RawLeadCandidate

logger = logging.getLogger(__name__)


class DaDataConnector:
    """DaData.ru async data connector. Free tier: 1000 requests/day."""

    def __init__(self, settings: Settings):
        self._settings = settings
        self._api_key = settings.dadata_api_key
        self._secret_key = settings.dadata_secret_key

    async def fetch(self, filters: SearchFilters) -> list[RawLeadCandidate]:
        if not self._api_key:
            logger.warning("DADATA_API_KEY not set, skipping DaData")
            return []

        query = self._build_query(filters)
        if not query:
            return []

        try:
            from dadata import DadataAsync
        except ImportError:
            logger.warning("dadata package not installed. Run: pip install dadata")
            return []

        candidates: list[RawLeadCandidate] = []
        try:
            async with DadataAsync(self._api_key, self._secret_key) as dadata:
                result = await dadata.suggest("party", query, count=50)
                for item in result or []:
                    candidate = self._parse_party(item, filters)
                    if candidate:
                        candidates.append(candidate)
        except Exception as exc:
            logger.warning("DaData fetch failed: %s", exc)
            return []

        seen: set[str] = set()
        unique: list[RawLeadCandidate] = []
        for c in candidates:
            key = c.inn or c.company_name.lower()
            if key and key not in seen:
                seen.add(key)
                unique.append(c)
        return unique[: self._settings.search_max_results]

    def _build_query(self, filters: SearchFilters) -> str:
        parts: list[str] = []
        if filters.extra.keywords:
            parts.append(filters.extra.keywords)
        if filters.extra.geography:
            parts.append(filters.extra.geography)
        parts.append("вентиляция")
        return " ".join(parts).strip()

    def _parse_party(self, item: dict, filters: SearchFilters) -> RawLeadCandidate | None:
        data = item.get("data") or {}
        name = data.get("name", {}).get("short_with_opf") or data.get("name", {}).get("short") or item.get("value")
        if not name:
            return None

        inn = data.get("inn")
        ogrn = data.get("ogrn")
        address = data.get("address", {}).get("value", "")
        region = self._extract_region(address)

        okved = data.get("okved")
        okved_codes = [okved] if okved else []

        status = data.get("state", {}).get("status", "")
        is_active = status == "ACTIVE"

        reg_date = data.get("state", {}).get("registration_date")
        company_age = self._calculate_age(reg_date)

        segment = self._detect_segment(okved_codes, filters.checkboxes)
        vent_mention = self._is_ventilation_company(name, okved_codes)

        return RawLeadCandidate(
            company_name=name,
            inn=inn,
            ogrn=ogrn,
            segment=segment,
            region=region,
            source="dadata",
            okved_codes=okved_codes,
            turnover_mln=None,
            employees=data.get("employee_count"),
            website=None,
            contact_name=None,
            contact_phone=None,
            contact_email=None,
            has_tenders_12m=False,
            has_sro=False,
            has_website=False,
            web_active_6m=False,
            vent_mention=vent_mention,
            company_age_years=company_age,
            is_legal_entity=True,
            not_bankrupt=is_active,
            has_portfolio=False,
            multi_region=False,
            raw_data={"address": address, "status": status, "okved": okved},
        )

    def _extract_region(self, address: str | None) -> str | None:
        if not address:
            return None
        region_keywords = [
            "Москва", "Московская область", "Санкт-Петербург", "Ленинградская область",
            "Самара", "Самарская", "Новосибирск", "Новосибирская",
            "Екатеринбург", "Свердловская", "Казань", "Татарстан",
            "Краснодар", "Краснодарский", "Воронеж", "Воронежская",
        ]
        for region in region_keywords:
            if region in address:
                return region
        return None

    def _calculate_age(self, reg_date: str | None) -> float | None:
        if not reg_date:
            return None
        try:
            from datetime import datetime
            date_obj = datetime.strptime(str(reg_date)[:10], "%Y-%m-%d")
            return round((datetime.now() - date_obj).days / 365.25, 1)
        except (ValueError, TypeError):
            return None

    def _detect_segment(self, okved_codes: list[str], checkboxes: list[str]) -> str:
        installer_codes = ["43.22", "43.22.1", "43.29", "43.99"]
        designer_codes = ["71.12", "71.12.1", "71.12.2", "71.12.3"]
        industrial_codes = ["28.23", "25.62", "28.29", "27.90"]
        contractor_codes = ["41.20", "42.99", "43.11", "43.21"]

        for code in okved_codes:
            if any(code.startswith(prefix) for prefix in installer_codes):
                return "installer"
            if any(code.startswith(prefix) for prefix in designer_codes):
                return "designer"
            if any(code.startswith(prefix) for prefix in industrial_codes):
                return "industrial"
            if any(code.startswith(prefix) for prefix in contractor_codes):
                return "contractor"

        checkbox_map = {
            "installer": "installer",
            "designer": "designer",
            "contractor": "contractor",
            "industrial": "industrial",
            "vent_mount": "installer",
            "ovik_design": "designer",
            "general_contract": "contractor",
            "industrial_prod": "industrial",
            "commercial_build": "contractor",
            "residential_build": "contractor",
        }
        for cb in checkboxes:
            if cb in checkbox_map:
                return checkbox_map[cb]
        return "installer"

    def _is_ventilation_company(self, name: str, okved_codes: list[str]) -> bool:
        keywords = ["вентил", "кондицион", "климат", "воздух", "овик", "овкв"]
        name_lower = name.lower()
        for kw in keywords:
            if kw in name_lower:
                return True
        return False
