#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""오운완 챌린지(https://jaginaya1-del.github.io/-/workout-challenge/) Web Push 발송 스크립트.

GitHub Actions(.github/workflows/workout-challenge-push.yml)에서 KST 09:30·11:00·14:00·15:00·16:00·18:00·20:00
스케줄로 실행되어, 새 Firebase RTDB 의 `/pushSubscriptions/{memberId}` 에 등록된 구독자에게
그 시간대에 맞는 운동 멘트를 Web Push(pywebpush)로 보냅니다. 404/410 만료 구독은 자동으로 지웁니다.

환경변수 (= GitHub Secrets):
    CHALLENGE_FIREBASE_URL        새 무료 Firebase Realtime Database 주소 (예: https://xxx-default-rtdb.firebaseio.com)
    CHALLENGE_VAPID_PRIVATE_KEY   VAPID 개인키 (PEM 또는 base64url 32바이트)
    CHALLENGE_VAPID_PUBLIC_KEY    VAPID 공개키 (base64url, 브라우저의 VAPID_PUBLIC_KEY 와 같은 값)
    CHALLENGE_VAPID_SUBJECT       VAPID subject (예: mailto:you@example.com, 비우면 기본값 사용)
    CHALLENGE_SLOT                (선택) 수동 실행 시 시간대 강제 지정 예: 09:30
    CHALLENGE_SCHEDULE            (선택) GitHub cron 문자열 → 시간대 매핑에 사용
    CHALLENGE_DRY_RUN             (선택) 1/true 이면 발송 없이 구독 목록만 확인

종료 코드:
    0 = 발송 성공 / 구독자 0명 / 설정(Secrets)이 비어 있어 건너뜀
    1 = 일부 구독 발송 실패
    2 = 설정·통신 오류
"""

from __future__ import annotations

import argparse
import base64
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone

KST = timezone(timedelta(hours=9))
DEFAULT_APP_URL = "https://jaginaya1-del.github.io/-/workout-challenge/"
DEFAULT_SUBJECT = "mailto:jaginaya1@naver.com"
DEFAULT_TTL = 86400

# KST 시간대별 알림 멘트 (하루 8세트 시간표: 09:30 줄1 / 11:00 스쿼1+킥1 / 14:00 킥2 / 15:00 스쿼2 / 16:00 줄2 / 18:00 스쿼3 / 20:00 킥3)
SLOTS = {
    "09:30": {"body": "⏳ 줄넘기·제자리 뛰기 1세트 시간! 5분만 뛰어 볼까요? 💪"},
    "11:00": {"body": "🦵🍑 스쿼트 1세트 + 스탠딩 킥백 1세트 시간! 3초·1.5초 자동 템포로 가요!"},
    "14:00": {"body": "🍑 스탠딩 킥백 2세트 시간! 오른쪽 50 → 왼쪽 50, 1.5초 자동 템포로!"},
    "15:00": {"body": "🦵 스쿼트 2세트 시간! 3초 자동 템포로 30개 가요!"},
    "16:00": {"body": "⏳ 줄넘기·제자리 뛰기 2세트 시간! 5분만 더 뛰어요!"},
    "18:00": {"body": "🦵 스쿼트 3세트 시간! 오늘 마지막 스쿼트예요!"},
    "20:00": {"body": "🍑 스탠딩 킥백 3세트 시간! 오늘 8세트 마무리해요! 🏆"},
}
DEFAULT_MESSAGE = {"body": "오늘의 8세트, 지금 시작해요! 💪"}

# GitHub Actions cron(UTC) → KST 시간대
CRON_SLOTS = {
    "30 0 * * *": "09:30",
    "0 2 * * *": "11:00",
    "0 5 * * *": "14:00",
    "0 6 * * *": "15:00",
    "0 7 * * *": "16:00",
    "0 9 * * *": "18:00",
    "0 11 * * *": "20:00",
}

REQUIRED_ENV = [
    ("CHALLENGE_FIREBASE_URL", "새 무료 Firebase Realtime Database 주소"),
    ("CHALLENGE_VAPID_PRIVATE_KEY", "VAPID 개인키(PEM 또는 base64url 32바이트)"),
    ("CHALLENGE_VAPID_PUBLIC_KEY", "VAPID 공개키(base64url)"),
]


# ------------------------------------------------------------------ 설정 / 키
def _clean(v: str | None) -> str:
    return (v or "").strip()


def read_env() -> dict:
    return {
        "base_url": _clean(os.environ.get("CHALLENGE_FIREBASE_URL")).rstrip("/"),
        "private_key": _clean(os.environ.get("CHALLENGE_VAPID_PRIVATE_KEY")),
        "public_key": _clean(os.environ.get("CHALLENGE_VAPID_PUBLIC_KEY")),
        "subject": _clean(os.environ.get("CHALLENGE_VAPID_SUBJECT")),
        "slot": _clean(os.environ.get("CHALLENGE_SLOT")),
        "schedule": _clean(os.environ.get("CHALLENGE_SCHEDULE")),
        "dry_run": _clean(os.environ.get("CHALLENGE_DRY_RUN")).lower() in ("1", "true", "yes", "y"),
    }


def missing_env(cfg: dict) -> list[tuple[str, str]]:
    return [(name, desc) for name, desc in REQUIRED_ENV if not cfg.get(name_to_cfg(name))]


def name_to_cfg(name: str) -> str:
    return {
        "CHALLENGE_FIREBASE_URL": "base_url",
        "CHALLENGE_VAPID_PRIVATE_KEY": "private_key",
        "CHALLENGE_VAPID_PUBLIC_KEY": "public_key",
    }[name]


def b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def b64url_decode(text: str) -> bytes:
    s = str(text).strip()
    s += "=" * (-len(s) % 4)
    return base64.urlsafe_b64decode(s)


def private_key_to_pem(raw: str) -> str:
    """PEM 문자열이면 그대로, base64url 32바이트 스칼라면 P-256 PEM(PKCS8)으로 바꿔 돌려준다."""
    text = raw.replace("\\n", "\n").strip()
    if text.startswith("-----BEGIN"):
        return text
    try:
        from cryptography.hazmat.primitives import serialization
        from cryptography.hazmat.primitives.asymmetric import ec
    except ImportError as err:  # pragma: no cover
        raise RuntimeError("cryptography 패키지가 필요해요 (pip install cryptography)") from err

    blob = b64url_decode(text)
    # DER(PKCS8/EC) 키를 그대로 준 경우도 허용
    try:
        key = serialization.load_der_private_key(blob, password=None)
    except Exception:
        if len(blob) != 32:
            raise ValueError(f"VAPID 개인키 형식을 알 수 없어요 ({len(blob)} bytes, 32바이트 base64url 또는 PEM 이어야 함)")
        key = ec.derive_private_key(int.from_bytes(blob, "big"), ec.SECP256R1())
    if not isinstance(key, ec.EllipticCurvePrivateKey) or not isinstance(key.curve, ec.SECP256R1):
        raise ValueError("VAPID 키는 P-256(prime256v1) EC 키여야 해요")
    return key.private_bytes(
        serialization.Encoding.PEM,
        serialization.PrivateFormat.PKCS8,
        serialization.NoEncryption(),
    ).decode("ascii")


def public_key_from_private(pem: str) -> str:
    from cryptography.hazmat.primitives import serialization
    from cryptography.hazmat.primitives.asymmetric import ec

    key = serialization.load_pem_private_key(pem.encode("utf-8"), password=None)
    if not isinstance(key, ec.EllipticCurvePrivateKey) or not isinstance(key.curve, ec.SECP256R1):
        raise ValueError("VAPID 개인키는 P-256(prime256v1) EC 키여야 해요")
    raw = key.public_key().public_bytes(
        serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint
    )
    return b64url_encode(raw)


def validate_key_pair(private_pem: str, public_key: str) -> None:
    derived = public_key_from_private(private_pem)
    pub = public_key.strip()
    if pub and derived != pub:
        raise ValueError("CHALLENGE_VAPID_PUBLIC_KEY 가 개인키에서 나온 공개키와 달라요. 같은 키 쌍인지 확인해 주세요.")


# ------------------------------------------------------------------ 시간대 선택
def _slot_minutes(slot: str) -> int:
    h, m = slot.split(":")
    return int(h) * 60 + int(m)


def pick_slot(explicit: str = "", schedule: str = "", now: datetime | None = None) -> str | None:
    """발송할 KST 시간대를 고른다. 못 고르면 None(범용 멘트)."""
    now = now or datetime.now(KST)
    if explicit:
        e = explicit.strip()
        if e in SLOTS:
            return e
        if ":" in e:
            h, m = e.split(":", 1)
            cand = f"{int(h):02d}:{int(m):02d}"
            if cand in SLOTS:
                return cand
        return None  # 'test' / 'any' 등은 범용 멘트
    sched = " ".join(schedule.split())
    if sched in CRON_SLOTS:
        return CRON_SLOTS[sched]
    cur = now.astimezone(KST)
    cur_min = cur.hour * 60 + cur.minute
    best, best_diff = None, 10_000
    for slot in SLOTS:
        diff = abs(cur_min - _slot_minutes(slot))
        diff = min(diff, 1440 - diff)
        if diff < best_diff:
            best, best_diff = slot, diff
    return best if best_diff <= 30 else None


def build_message(slot: str | None, app_url: str) -> dict:
    body = (SLOTS.get(slot) or DEFAULT_MESSAGE)["body"]
    title = "오운완 챌린지" + (f" · {slot}" if slot else "")
    tag = "workout-challenge-" + (slot.replace(":", "") if slot else "anytime")
    return {"title": title, "body": body, "url": app_url, "tag": tag}


# ------------------------------------------------------------------ Firebase RTDB
def http_json(method: str, url: str, timeout: int = 20):
    req = urllib.request.Request(url, method=method, headers={
        "Accept": "application/json",
        "User-Agent": "WorkoutChallengePush/1.0",
        "Cache-Control": "no-cache",
    })
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.status, resp.read()
    except urllib.error.HTTPError as err:
        try:
            body = err.read()
        except Exception:
            body = b""
        return err.code, body
    except (urllib.error.URLError, OSError, TimeoutError) as err:
        return 0, str(getattr(err, "reason", err)).encode("utf-8", "replace")


def fetch_subscriptions(base_url: str) -> dict:
    url = base_url.rstrip("/") + "/pushSubscriptions.json"
    status, body = http_json("GET", url)
    if status != 200:
        snippet = body[:200].decode("utf-8", "replace")
        raise RuntimeError(f"구독 목록을 불러오지 못했어요: HTTP {status} {snippet}".strip())
    try:
        data = json.loads(body.decode("utf-8") or "null")
    except ValueError as err:
        raise RuntimeError("구독 목록 응답이 JSON 이 아니에요") from err
    if data is None:
        return {}
    if not isinstance(data, dict):
        raise RuntimeError("구독 목록 형식이 올바르지 않아요 (객체가 아님)")
    return data


def delete_subscription(base_url: str, key: str) -> bool:
    url = base_url.rstrip("/") + "/pushSubscriptions/" + urllib.parse.quote(str(key), safe="") + ".json"
    status, _ = http_json("DELETE", url)
    return status in (200, 204)


# ------------------------------------------------------------------ 발송
def _status_code_of(exc: Exception) -> int:
    resp = getattr(exc, "response", None)
    return int(getattr(resp, "status_code", 0) or 0)


def send_all(base_url: str, subscriptions: dict, payload: dict, private_pem: str, subject: str,
             dry_run: bool = False, ttl: int = DEFAULT_TTL, timeout: int = 20) -> dict:
    results, sent, failed, removed, skipped = [], 0, 0, 0, 0
    webpush = None
    if not dry_run:
        try:
            from pywebpush import WebPushException, webpush as _webpush  # type: ignore
            webpush = _webpush
        except ImportError as err:
            raise RuntimeError("pywebpush 패키지가 필요해요 (pip install pywebpush)") from err
    else:
        WebPushException = Exception  # type: ignore

    data_str = json.dumps(payload, ensure_ascii=False)
    for key, sub in subscriptions.items():
        sub = sub if isinstance(sub, dict) else {}
        endpoint = sub.get("endpoint")
        keys = sub.get("keys") if isinstance(sub.get("keys"), dict) else {}
        p256dh = keys.get("p256dh")
        auth = keys.get("auth")
        base_entry = {"member": str(key)[:16], "nickname": str(sub.get("nickname", ""))[:20]}

        if not isinstance(endpoint, str) or not endpoint.startswith("https://") or not p256dh or not auth:
            skipped += 1
            results.append({**base_entry, "status": "skipped", "detail": "endpoint/keys 형식이 올바르지 않아요"})
            continue

        if dry_run:
            results.append({**base_entry, "status": "dry-run", "host": urllib.parse.urlsplit(endpoint).netloc})
            continue

        try:
            webpush(
                subscription_info={"endpoint": endpoint, "keys": {"p256dh": p256dh, "auth": auth}},
                data=data_str,
                vapid_private_key=private_pem,
                vapid_claims={"sub": subject},
                ttl=ttl,
                urgency="high",
                timeout=timeout,
            )
            sent += 1
            results.append({**base_entry, "status": "sent"})
        except WebPushException as err:  # type: ignore[misc]
            code = _status_code_of(err)
            if code in (404, 410):
                removed += 1
                deleted = delete_subscription(base_url, key)
                results.append({**base_entry, "status": "expired", "httpStatus": code, "deleted": deleted})
            else:
                failed += 1
                results.append({**base_entry, "status": "failed", "httpStatus": code, "detail": str(err)[:200]})
        except Exception as err:  # 구독 하나가 깨져도 전체가 멈추지 않게
            failed += 1
            results.append({**base_entry, "status": "failed", "detail": str(err)[:200]})

    return {
        "ok": failed == 0,
        "dryRun": bool(dry_run),
        "title": payload.get("title"),
        "body": payload.get("body"),
        "subscribers": len(subscriptions),
        "sent": sent,
        "failed": failed,
        "expiredRemoved": removed,
        "skipped": skipped,
        "results": results,
    }


def print_missing_guidance(missing: list[tuple[str, str]], slot: str | None) -> None:
    names = ", ".join(name for name, _ in missing)
    print("[안내] 오운완 챌린지 운동 알림 설정(Secrets)이 아직 없어 발송을 건너뜁니다.")
    print(f"  빠진 Secrets: {names}")
    for name, desc in missing:
        print(f"    - {name}: {desc}")
    print("  해결 방법:")
    print("    1) 새 무료 Firebase 프로젝트를 만들고 Realtime Database 를 생성 → 주소를 CHALLENGE_FIREBASE_URL 에 등록")
    print("    2) 웹 푸시 인증서(VAPID 키 쌍)를 발급 → 공개키는 workout-challenge/index.html 의 VAPID_PUBLIC_KEY 에도 넣기")
    print("    3) 저장소 Settings → Secrets and variables → Actions 에 위 값들을 등록")
    print("    4) GitHub Actions 탭에서 '오운완 챌린지 운동 알림' 을 Run workflow 로 한 번 수동 실행해 확인")
    print("[안내] 설정이 비어 있는 동안에도 이 작업은 정상 종료(exit 0)합니다.")
    print(json.dumps({"ok": True, "skipped": True, "reason": "missing-secrets", "missing": [n for n, _ in missing],
                      "slot": slot}, ensure_ascii=False))


# ------------------------------------------------------------------ 자가진단
def self_test(cfg: dict) -> dict:
    checks = []
    # 1) 시간대 매핑
    assert pick_slot("", "0 2 * * *") == "11:00"
    assert pick_slot("", "30 0 * * *") == "09:30"
    assert pick_slot("", "0 11 * * *") == "20:00"
    assert pick_slot("9:30") == "09:30"
    assert pick_slot("test") is None
    sample_now = datetime(2026, 12, 22, 15, 5, tzinfo=KST)
    assert pick_slot("", "", sample_now) == "15:00"
    checks.append("cron/시간대 매핑 OK")

    # 2) 메시지
    msg = build_message("09:30", DEFAULT_APP_URL)
    assert msg["url"] == DEFAULT_APP_URL and msg["tag"] == "workout-challenge-0930" and "줄넘기" in msg["body"]
    checks.append("시간대별 멘트 OK")

    # 3) 키 변환·검증 (임시 키로)
    try:
        from cryptography.hazmat.primitives import serialization
        from cryptography.hazmat.primitives.asymmetric import ec

        k = ec.generate_private_key(ec.SECP256R1())
        scalar = k.private_numbers().private_value.to_bytes(32, "big")
        pem = private_key_to_pem(b64url_encode(scalar))
        pub = public_key_from_private(pem)
        validate_key_pair(pem, pub)
        try:
            validate_key_pair(pem, b64url_encode(b"\x04" + b"\x00" * 64))
            raise AssertionError("잘못된 공개키를 통과시켰어요")
        except ValueError:
            pass
        checks.append("VAPID 키 변환·쌍 검증 OK")
    except ImportError:
        checks.append("cryptography 없음 — 키 검증은 건너뜀")

    # 4) 실제 설정이 들어 있으면 형식만 확인
    if cfg.get("private_key") and cfg.get("public_key"):
        pem = private_key_to_pem(cfg["private_key"])
        validate_key_pair(pem, cfg["public_key"])
        checks.append("등록된 VAPID 키 쌍 일치 OK")
    else:
        checks.append("등록된 Secrets 없음 — 건너뜀")

    # 5) pywebpush 설치 여부
    try:
        import pywebpush  # noqa: F401
        checks.append("pywebpush 사용 가능")
    except ImportError:
        checks.append("pywebpush 미설치 — 실제 발송 시 pip install pywebpush 필요")

    return {"ok": True, "selftest": checks}


# ------------------------------------------------------------------ CLI
def parse_args(argv=None):
    p = argparse.ArgumentParser(description="오운완 챌린지 Web Push 발송 (Firebase /pushSubscriptions → 구독자 전체)")
    p.add_argument("--slot", default="", help="KST 시간대 강제 지정 (예: 09:30, 또는 test=범용 멘트)")
    p.add_argument("--dry-run", action="store_true", help="발송하지 않고 구독 목록·설정만 확인")
    p.add_argument("--selftest", action="store_true", help="네트워크 없이 매핑·키·패키지 자가진단")
    p.add_argument("--url", default="", help=f"알림 클릭 시 열 앱 주소 (기본: {DEFAULT_APP_URL})")
    p.add_argument("--ttl", type=int, default=DEFAULT_TTL, help="TTL 초 (기본 86400)")
    return p.parse_args(argv)


def main(argv=None) -> int:
    args = parse_args(argv)
    cfg = read_env()
    slot = pick_slot(args.slot or cfg["slot"], cfg["schedule"])

    if args.selftest:
        try:
            result = self_test(cfg)
        except Exception as err:
            print(json.dumps({"ok": False, "error": f"자가진단 실패: {err}"}, ensure_ascii=False))
            return 2
        print(json.dumps(result, ensure_ascii=False))
        return 0

    missing = missing_env(cfg)
    if missing:
        print_missing_guidance(missing, slot)
        return 0

    app_url = args.url or DEFAULT_APP_URL
    payload = build_message(slot, app_url)
    subject = cfg["subject"] or DEFAULT_SUBJECT
    if not cfg["subject"]:
        print(f"[안내] CHALLENGE_VAPID_SUBJECT 가 비어 있어 기본값({DEFAULT_SUBJECT})을 사용합니다.")

    try:
        private_pem = private_key_to_pem(cfg["private_key"])
        validate_key_pair(private_pem, cfg["public_key"])
    except Exception as err:
        print(json.dumps({"ok": False, "error": f"VAPID 키 설정 오류: {err}"}, ensure_ascii=False))
        sys.stderr.write(f"VAPID 키 설정 오류: {err}\n")
        return 2

    try:
        subscriptions = fetch_subscriptions(cfg["base_url"])
    except Exception as err:
        print(json.dumps({"ok": False, "error": str(err), "slot": slot}, ensure_ascii=False))
        sys.stderr.write(f"구독 목록 조회 실패: {err}\n")
        return 2

    if not subscriptions:
        print(json.dumps({"ok": True, "subscribers": 0, "slot": slot, "note": "등록된 구독자가 아직 없어요."},
                         ensure_ascii=False))
        return 0

    try:
        summary = send_all(
            cfg["base_url"], subscriptions, payload, private_pem, subject,
            dry_run=bool(args.dry_run or cfg["dry_run"]), ttl=args.ttl,
        )
    except Exception as err:
        print(json.dumps({"ok": False, "error": str(err), "slot": slot}, ensure_ascii=False))
        sys.stderr.write(f"발송 실패: {err}\n")
        return 2

    summary["slot"] = slot
    print(json.dumps(summary, ensure_ascii=False))
    return 0 if summary["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
