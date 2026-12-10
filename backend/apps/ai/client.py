"""Gemini REST client tuned for the FREE tier.

* model chain (GEMINI_MODELS) – falls through to the next model on 404/429/5xx
* in-process requests-per-minute limiter + DB-backed requests-per-day budget (never exceeds the free quota)
* DB response cache (identical prompt -> no API call)
* every failure raises AIUnavailable so callers can drop to deterministic offline content
"""
import hashlib
import json
import re
import threading
import time
from collections import deque
from datetime import timedelta

import requests
from django.conf import settings
from django.db import transaction
from django.db.models import F
from django.utils import timezone


class AIUnavailable(Exception):
    pass


def extract_json(text):
    t = text.strip()
    t = re.sub(r"^```(?:json)?\s*|\s*```$", "", t, flags=re.I)
    try:
        return json.loads(t)
    except json.JSONDecodeError:
        m = re.search(r"(\{.*\}|\[.*\])", t, flags=re.S)
        if m:
            return json.loads(m.group(1))
        raise


class GeminiClient:
    def __init__(self):
        self._lock = threading.Lock()
        self._stamps = deque()
        self._dead_models = {}   # model -> retry_after_ts (e.g. 404 / quota exhausted)

    # ---------------------------------------------------------------- budget
    def configured(self):
        return bool(settings.GEMINI_API_KEY)

    def calls_today(self):
        from .models import AIUsage
        try:
            row = AIUsage.objects.filter(day=timezone.localdate()).first()
            return row.calls if row else 0
        except Exception:
            return 0

    def _reserve_daily(self):
        from .models import AIUsage
        with transaction.atomic():
            row, _ = AIUsage.objects.select_for_update().get_or_create(day=timezone.localdate())
            if row.calls >= settings.GEMINI_RPD:
                raise AIUnavailable("Daily AI budget reached")
            AIUsage.objects.filter(pk=row.pk).update(calls=F("calls") + 1)

    def _fail_count(self):
        from .models import AIUsage
        AIUsage.objects.filter(day=timezone.localdate()).update(failures=F("failures") + 1)

    def _wait_rpm(self):
        deadline = time.time() + 12
        while True:
            with self._lock:
                now = time.time()
                while self._stamps and now - self._stamps[0] > 60:
                    self._stamps.popleft()
                if len(self._stamps) < settings.GEMINI_RPM:
                    self._stamps.append(now)
                    return
                wait = 60 - (now - self._stamps[0])
            if time.time() + wait > deadline:
                raise AIUnavailable("Rate limit – try again in a moment")
            time.sleep(min(wait, 2))

    # ---------------------------------------------------------------- cache
    @staticmethod
    def _key(parts):
        return hashlib.sha256(json.dumps(parts, sort_keys=True, ensure_ascii=False).encode()).hexdigest()

    def _cache_get(self, key):
        from .models import AICache
        row = AICache.objects.filter(key=key, created_at__gt=timezone.now() - timedelta(days=settings.AI_CACHE_TTL_DAYS)).first()
        if row:
            AICache.objects.filter(pk=row.pk).update(hits=F("hits") + 1)
            return row.response
        return None

    def _cache_set(self, key, kind, text):
        from .models import AICache
        AICache.objects.update_or_create(key=key, defaults={"kind": kind, "response": text, "created_at": timezone.now(), "hits": 0})

    # ---------------------------------------------------------------- core call
    def generate(self, prompt=None, *, system=None, contents=None, json_mode=False, temperature=0.4,
                 max_tokens=4096, kind="gen", use_cache=True):
        """Return generated text. `contents` (list of {role, text}) overrides `prompt` for multi-turn chat."""
        if not self.configured():
            raise AIUnavailable("GEMINI_API_KEY is not configured")
        turns = contents or [{"role": "user", "text": prompt}]
        key = self._key([system, turns, json_mode, round(temperature, 2)])
        if use_cache:
            hit = self._cache_get(key)
            if hit is not None:
                return hit
        body = {
            "contents": [{"role": "model" if t["role"] in ("assistant", "model") else "user", "parts": [{"text": t["text"]}]} for t in turns],
            "generationConfig": {"temperature": temperature, "maxOutputTokens": max_tokens},
        }
        if system:
            body["systemInstruction"] = {"parts": [{"text": system}]}
        if json_mode:
            body["generationConfig"]["responseMimeType"] = "application/json"

        last_err = "no model available"
        for model in settings.GEMINI_MODELS:
            if self._dead_models.get(model, 0) > time.time():
                continue
            for attempt in range(2):
                self._reserve_daily()
                self._wait_rpm()
                try:
                    r = requests.post(f"{settings.GEMINI_BASE_URL}/models/{model}:generateContent", json=body,
                                      headers={"x-goog-api-key": settings.GEMINI_API_KEY, "Content-Type": "application/json"},
                                      timeout=settings.GEMINI_TIMEOUT)
                except requests.RequestException as e:
                    last_err = f"network: {e.__class__.__name__}"
                    self._fail_count()
                    break
                if r.status_code == 200:
                    text = self._text(r.json())
                    if text:
                        if use_cache:
                            self._cache_set(key, kind, text)
                        return text
                    last_err = "empty/blocked response"
                    break
                self._fail_count()
                last_err = f"{model}: HTTP {r.status_code}"
                if r.status_code in (404, 400):          # unknown model / bad request -> try next model
                    self._dead_models[model] = time.time() + 3600
                    break
                if r.status_code == 429:                  # quota -> pause this model briefly, try next
                    self._dead_models[model] = time.time() + 60
                    break
                if r.status_code in (500, 502, 503, 504) and attempt == 0:
                    time.sleep(1.5)
                    continue
                break
        raise AIUnavailable(last_err)

    @staticmethod
    def _text(data):
        try:
            cands = data.get("candidates") or []
            if not cands:
                return ""
            parts = cands[0].get("content", {}).get("parts", [])
            return "".join(p.get("text", "") for p in parts if not p.get("thought")).strip()
        except Exception:
            return ""

    def generate_json(self, prompt, *, system=None, temperature=0.5, max_tokens=6000, kind="json"):
        last = None
        for attempt in range(2):
            text = self.generate(prompt + ("" if attempt == 0 else "\n\nReturn ONLY valid JSON, no commentary."),
                                 system=system, json_mode=True, temperature=temperature if attempt == 0 else 0.2,
                                 max_tokens=max_tokens, kind=kind, use_cache=(attempt == 0))
            try:
                return extract_json(text)
            except Exception as e:  # malformed JSON
                last = e
        raise AIUnavailable(f"Model returned invalid JSON: {last}")


gemini = GeminiClient()


def try_ai(fn, *args, **kwargs):
    """Run an AI call; return None instead of raising when AI is unavailable."""
    try:
        return fn(*args, **kwargs)
    except AIUnavailable:
        return None
