
from fastapi import APIRouter, Query, HTTPException
import requests
from math import radians, sin, cos, sqrt, atan2

router = APIRouter()

HEADERS = {
    "User-Agent": "LifeGuardAI/1.0 (healthcare-finder)",
    "Accept": "application/json",
}

NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"

# Try another server if one Overpass server is unavailable.
OVERPASS_URLS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
]


def distance(lat1, lon1, lat2, lon2):
    earth_radius = 6371

    lat1 = radians(float(lat1))
    lon1 = radians(float(lon1))
    lat2 = radians(float(lat2))
    lon2 = radians(float(lon2))

    dlat = lat2 - lat1
    dlon = lon2 - lon1

    a = (
        sin(dlat / 2) ** 2
        + cos(lat1) * cos(lat2) * sin(dlon / 2) ** 2
    )

    a = max(0, min(1, a))
    c = 2 * atan2(sqrt(a), sqrt(1 - a))

    return round(earth_radius * c, 2)


def get_coordinates(place):
    corrections = {
        "banglore": "Bengaluru",
        "benglore": "Bengaluru",
        "bengaluru": "Bengaluru",
        "bangalore": "Bengaluru",
        "bombay": "Mumbai",
        "madras": "Chennai",
        "calcutta": "Kolkata",
    }

    place = corrections.get(place.strip().lower(), place.strip())

    try:
        response = requests.get(
            NOMINATIM_URL,
            params={
                "q": place,
                "format": "json",
                "limit": 1,
            },
            headers=HEADERS,
            timeout=(5, 12),
        )

        response.raise_for_status()
        results = response.json()

    except (requests.RequestException, ValueError) as exc:
        print("NOMINATIM ERROR:", repr(exc))
        raise HTTPException(
            status_code=502,
            detail="Location lookup service is temporarily unavailable. Please try again.",
        )

    if not results:
        raise HTTPException(
            status_code=404,
            detail=f"Could not find location: {place}",
        )

    return float(results[0]["lat"]), float(results[0]["lon"]), place



def build_overpass_query(lat, lon, category):
    radius = 5000

    category_filters = {
        "all": [
            '[amenity~"^(hospital|clinic|pharmacy)$"]',
            '[healthcare~"^(hospital|clinic|pharmacy|laboratory|diagnostic)$"]',
        ],
        "hospitals": [
            '[amenity="hospital"]',
            '[healthcare="hospital"]',
        ],
        "clinics": [
            '[amenity="clinic"]',
            '[healthcare="clinic"]',
        ],
        "pharmacies": [
            '[amenity="pharmacy"]',
            '[healthcare="pharmacy"]',
        ],
        "diagnostics": [
            '[healthcare~"^(laboratory|diagnostic)$"]',
            '[amenity="doctors"]',
        ],
    }

    if category not in category_filters:
        raise HTTPException(
            status_code=400,
            detail="Invalid category.",
        )

    clauses = []

    for tag_filter in category_filters[category]:
        clauses.append(
            f"nwr(around:{radius},{lat},{lon}){tag_filter};"
        )

    return (
        "[out:json][timeout:45];"
        "(" + "".join(clauses) + ");"
        "out center tags;"
    )


    if category not in category_filters:
        raise HTTPException(
            status_code=400,
            detail="Invalid category.",
        )

    clauses = []

    for tag_filter in category_filters[category]:
        clauses.append(
            f"nwr(around:{radius},{lat},{lon}){tag_filter};"
        )

    return (
        "[out:json][timeout:20];"
        "(" + "".join(clauses) + ");"
        "out center tags;"
    )



def get_overpass_data(query):
    for url in OVERPASS_URLS:
        try:
            print("Trying Overpass server:", url)

            response = requests.post(
                url,
                data={"data": query},
                headers=HEADERS,
                timeout=(10, 60),
            )

            response.raise_for_status()
            data = response.json()

            if not isinstance(data, dict):
                raise ValueError("Invalid Overpass response")

            print(
                "Nearby facilities retrieved:",
                len(data.get("elements", []))
            )

            return data

        except (requests.RequestException, ValueError) as exc:
            print(f"OVERPASS ERROR ({url}):", repr(exc))

    raise HTTPException(
        status_code=502,
        detail="Healthcare search services are unavailable. Please try again later.",
    )



def get_facility_kind(tags):
    amenity = tags.get("amenity", "")
    healthcare = tags.get("healthcare", "")

    if amenity == "hospital" or healthcare == "hospital":
        return "hospital"

    if amenity == "pharmacy" or healthcare == "pharmacy":
        return "pharmacy"

    if amenity == "clinic" or healthcare == "clinic":
        return "clinic"

    return "diagnostic"


@router.get("/nearby")
def nearby(
    place: str | None = Query(default=None, min_length=2),
    category: str = Query(default="all"),
    lat: float | None = Query(default=None),
    lon: float | None = Query(default=None),
):
    category = category.strip().lower()

    valid_categories = [
        "all",
        "hospitals",
        "clinics",
        "pharmacies",
        "diagnostics",
    ]

    if category not in valid_categories:
        raise HTTPException(
            status_code=400,
            detail="Invalid category.",
        )

    # GPS coordinates must be provided together.
    if (lat is None) != (lon is None):
        raise HTTPException(
            status_code=400,
            detail="Both latitude and longitude are required.",
        )

    # Use GPS coordinates when available.
    if lat is not None and lon is not None:
        if not (-90 <= lat <= 90 and -180 <= lon <= 180):
            raise HTTPException(
                status_code=400,
                detail="Invalid GPS coordinates.",
            )

        search_lat = lat
        search_lon = lon
        location_name = "Your current location"

    # Otherwise, search using the entered place.
    else:
        if not place or len(place.strip()) < 2:
            raise HTTPException(
                status_code=400,
                detail="Enter a valid city or location.",
            )

        search_lat, search_lon, location_name = get_coordinates(place)

    query = build_overpass_query(
        search_lat,
        search_lon,
        category,
    )

    data = get_overpass_data(query)

    facilities = []
    seen = set()

    for item in data.get("elements", []):
        tags = item.get("tags", {})

        facility_lat = item.get("lat")
        facility_lon = item.get("lon")

        # Ways and relations may have center coordinates.
        if facility_lat is None or facility_lon is None:
            center = item.get("center", {})
            facility_lat = center.get("lat")
            facility_lon = center.get("lon")

        if facility_lat is None or facility_lon is None:
            continue

        unique_key = (item.get("type"), item.get("id"))

        if unique_key in seen:
            continue

        seen.add(unique_key)

        kind = get_facility_kind(tags)

        name = (
            tags.get("name")
            or tags.get("name:en")
            or "Unnamed facility"
        )

        address = (
            tags.get("addr:full")
            or ", ".join(
                str(tags[key])
                for key in (
                    "addr:street",
                    "addr:suburb",
                    "addr:city",
                )
                if tags.get(key)
            )
            or location_name
        )

        facility_lat = float(facility_lat)
        facility_lon = float(facility_lon)

        facilities.append({
            "id": f'{item.get("type", "facility")}-{item.get("id", len(facilities))}',
            "name": name,
            "address": address,
            "kind": kind,
            "distanceKm": distance(
                search_lat,
                search_lon,
                facility_lat,
                facility_lon,
            ),
            "phone": (
                tags.get("phone")
                or tags.get("contact:phone")
                or "Not Available"
            ),
            "open24h": tags.get("opening_hours") == "24/7",
            "latitude": facility_lat,
            "longitude": facility_lon,
        })

    facilities.sort(
        key=lambda facility: facility["distanceKm"]
    )

    return facilities
