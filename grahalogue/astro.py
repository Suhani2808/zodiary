"""Vedic chart maths: Sun, Moon, ascendant, nakshatra and Vimshottari dasha.

Positions use the short series in Jean Meeus, Astronomical Algorithms (ch. 25, 47).
Everything is calculated in code. No position is ever written by a language model.
"""
from datetime import datetime, timedelta, timezone
from math import atan2, cos, degrees, floor, radians, sin, tan

SIGNS = ["Mesha", "Vrishabha", "Mithuna", "Karka", "Simha", "Kanya", "Tula", "Vrischika", "Dhanu", "Makara", "Kumbha", "Meena"]
NAKSHATRAS = ["Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha",
              "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha",
              "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati"]
DASHA = [("Ketu", 7), ("Venus", 20), ("Sun", 6), ("Moon", 10), ("Mars", 7), ("Rahu", 18), ("Jupiter", 16), ("Saturn", 19), ("Mercury", 17)]
NAK = 360 / 27
YEAR = 365.25

# D, M, M', F, coefficient in millionths of a degree
MOON = [(0,0,1,0,6288774),(2,0,-1,0,1274027),(2,0,0,0,658314),(0,0,2,0,213618),(0,1,0,0,-185116),(0,0,0,2,-114332),
        (2,0,-2,0,58793),(2,-1,-1,0,57066),(2,0,1,0,53322),(2,-1,0,0,45758),(0,1,-1,0,-40923),(1,0,0,0,-34720),
        (0,1,1,0,-30383),(2,0,0,-2,15327),(0,0,1,2,-12528),(0,0,1,-2,10980),(4,0,-1,0,10675),(0,0,3,0,10034),
        (4,0,-2,0,8548),(2,1,-1,0,-7888),(2,1,0,0,-6766),(1,0,-1,0,-5163),(1,1,0,0,4987),(2,-1,1,0,4036),
        (2,0,2,0,3994),(4,0,0,0,3861),(2,0,-3,0,3665),(0,1,-2,0,-2689),(2,0,-1,2,-2602),(2,-1,-2,0,2390),
        (1,0,1,0,-2348),(2,-2,0,0,2236),(0,1,2,0,-2120),(0,2,0,0,-2069),(2,-2,-1,0,2048)]


def julian(dt):
    return dt.astimezone(timezone.utc).timestamp() / 86400 + 2440587.5


def centuries(jd):
    return (jd - 2451545.0) / 36525


def sun(T):
    """Tropical longitude of the Sun in degrees."""
    L = 280.46646 + 36000.76983 * T + 0.0003032 * T * T
    M = radians(357.52911 + 35999.05029 * T - 0.0001537 * T * T)
    C = (1.914602 - 0.004817 * T) * sin(M) + (0.019993 - 0.000101 * T) * sin(2 * M) + 0.000289 * sin(3 * M)
    return (L + C) % 360


def moon(T):
    """Tropical longitude of the Moon in degrees."""
    Lp = 218.3164477 + 481267.88123421 * T - 0.0015786 * T**2 + T**3 / 538841
    D = radians(297.8501921 + 445267.1114034 * T - 0.0018819 * T**2 + T**3 / 545868)
    M = radians(357.5291092 + 35999.0502909 * T - 0.0001536 * T**2)
    Mp = radians(134.9633964 + 477198.8675055 * T + 0.0087414 * T**2 + T**3 / 69699)
    F = radians(93.2720950 + 483202.0175233 * T - 0.0036539 * T**2)
    E = 1 - 0.002516 * T - 0.0000074 * T**2
    s = sum(c * E ** abs(m) * sin(d * D + m * M + mp * Mp + f * F) for d, m, mp, f, c in MOON)
    s += 3958 * sin(radians(119.75 + 131.849 * T)) + 1962 * sin(radians(Lp) - F) + 318 * sin(radians(53.09 + 479264.290 * T))
    return (Lp + s / 1e6) % 360


def ayanamsa(T):
    """Lahiri ayanamsa, linear approximation around J2000."""
    return 23.853 + 1.39697 * T


def ascendant(jd, lat, lon):
    T = centuries(jd)
    eps = radians(23.4392911 - 0.0130042 * T)
    ramc = radians((280.46061837 + 360.98564736629 * (jd - 2451545.0) + 0.000387933 * T * T + lon) % 360)
    return degrees(atan2(cos(ramc), -(sin(ramc) * cos(eps) + tan(radians(lat)) * sin(eps)))) % 360


def sign(x):
    return SIGNS[int(x % 360 // 30)]


def nakshatra(x):
    x %= 360
    i = int(x // NAK)
    return NAKSHATRAS[i], int((x - i * NAK) // (NAK / 4)) + 1


def dashas(moon_sid, born):
    """Vimshottari periods. The first one is already partly used at birth."""
    i = int(moon_sid // NAK)
    used = (moon_sid - i * NAK) / NAK
    start = born - timedelta(days=DASHA[i % 9][1] * YEAR * used)
    out = []
    for k in range(9):
        lord, years = DASHA[(i + k) % 9]
        end = start + timedelta(days=years * YEAR)
        out.append({"lord": lord, "start": max(start, born).date().isoformat(), "end": end.date().isoformat()})
        start = end
    return out


def chart(local: datetime, lat: float, lon: float, time_known=True):
    """Build a chart. With no birth time, report what is uncertain instead of guessing."""
    if local.tzinfo is None:
        raise ValueError("birth time needs a time zone")
    if not -66 <= lat <= 66:
        raise ValueError("the ascendant is not reliable near the poles")
    jd = julian(local)
    T = centuries(jd + 69 / 86400)  # clock time to dynamical time, about 69 s today
    ay = ayanamsa(T)
    m, s = (moon(T) - ay) % 360, (sun(T) - ay) % 360
    nak, pada = nakshatra(m)
    edge = min(m % NAK, NAK - m % NAK)
    out = {"moon": {"longitude": round(m, 2), "sign": sign(m), "nakshatra": nak, "pada": pada},
           "sun": {"longitude": round(s, 2), "sign": sign(s)}, "ayanamsa": round(ay, 3), "warnings": []}
    if time_known:
        a = (ascendant(jd, lat, lon) - ay) % 360
        out["lagna"] = {"longitude": round(a, 2), "sign": sign(a)}
        out["dashas"] = dashas(m, local)
        if edge < 0.1:
            out["warnings"].append("The Moon is close to a nakshatra boundary, so a small time error could change it.")
    else:
        day = local.replace(hour=0, minute=0)
        ends = [(moon(centuries(julian(day + timedelta(hours=h)))) - ay) % 360 for h in (0, 24)]
        options = list(dict.fromkeys(nakshatra(x)[0] for x in ends))
        out["moon"] = {"sign_options": list(dict.fromkeys(sign(x) for x in ends)), "nakshatra_options": options}
        out["warnings"].append("Without a birth time, the ascendant and dasha periods cannot be calculated.")
    return out
