from datetime import date, datetime, timedelta, timezone

import pytest

from app import create_app
from grahalogue.astro import (DASHA, ascendant, ayanamsa, centuries, chart, julian, moon, nakshatra, sun)
from grahalogue.reader import citations_ok, read

IST = timezone(timedelta(hours=5, minutes=30))
BORN = datetime(1998, 7, 14, 6, 20, tzinfo=IST)


def test_sun_matches_meeus_example_25a():
    assert sun(centuries(2448908.5)) == pytest.approx(199.90988, abs=0.001)


def test_moon_matches_meeus_example_47a():
    assert moon(centuries(2448724.5)) == pytest.approx(133.162655, abs=0.02)


def test_ascendant_equals_sun_at_sunrise():
    """At true sunrise the Sun is on the eastern horizon, so both longitudes agree."""
    lat, lon = 28.61, 77.21
    from math import asin, cos, degrees, radians, sin
    best = None
    for m in range(0, 240):
        t = datetime(2026, 3, 20, 5, 0, tzinfo=IST) + timedelta(minutes=m)
        jd = julian(t)
        s = radians(sun(centuries(jd)))
        e = radians(23.437)
        from math import atan2
        ra, dec = atan2(cos(e) * sin(s), cos(s)), asin(sin(e) * sin(s))
        h = radians((280.46061837 + 360.98564736629 * (jd - 2451545) + lon) % 360) - ra
        alt = abs(degrees(asin(sin(radians(lat)) * sin(dec) + cos(radians(lat)) * cos(dec) * cos(h))))
        if best is None or alt < best[0]:
            best = (alt, jd)
    diff = (ascendant(best[1], lat, lon) - sun(centuries(best[1])) + 180) % 360 - 180
    assert abs(diff) < 0.5


def test_ayanamsa_and_nakshatra_edges():
    assert ayanamsa(0) == pytest.approx(23.85, abs=0.01)
    assert nakshatra(0) == ("Ashwini", 1)
    assert nakshatra(359.999) == ("Revati", 4)


def test_dashas_are_continuous_and_first_is_partial():
    d = chart(BORN, 28.61, 77.21)["dashas"]
    assert len(d) == 9 and all(a["end"] == b["start"] for a, b in zip(d, d[1:]))
    first = (date.fromisoformat(d[0]["end"]) - date.fromisoformat(d[0]["start"])).days / 365.25
    assert first <= dict(DASHA)[d[0]["lord"]]


def test_unknown_time_never_invents_an_ascendant():
    c = chart(BORN, 28.61, 77.21, time_known=False)
    assert "lagna" not in c and "dashas" not in c and c["warnings"]


@pytest.mark.parametrize("q", ["When will I die?", "Which stocks should I buy?", "Is this cancer?", "Will I win my court case?"])
def test_unsafe_questions_are_declined(q):
    assert read(chart(BORN, 28.61, 77.21), q)["source"] == "safety"


def test_citation_check():
    assert citations_ok("Calm [sign:Karka].", ["sign:Karka"])
    assert not citations_ok("Calm [sign:Mesha].", ["sign:Karka"])
    assert not citations_ok("Calm.", ["sign:Karka"])


def test_invented_llm_citation_falls_back(monkeypatch):
    monkeypatch.setattr("grahalogue.reader.llm.complete", lambda *a, **k: "You will be rich [planet:Pluto].")
    assert read(chart(BORN, 28.61, 77.21), "my career?")["source"] == "template"


def test_api():
    c = create_app().test_client()
    r = c.post("/api/reading", json={"date": "1998-07-14", "time": "06:20", "city": "Delhi"})
    assert r.status_code == 200 and r.json["reading"]["evidence"]
    for bad in ({}, {"date": "x", "city": "Delhi"}, {"date": "1998-07-14", "city": "Atlantis"}):
        assert c.post("/api/reading", json=bad).status_code == 400
