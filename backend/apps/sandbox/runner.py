"""Local code runner used by the playground, exercise evaluation, interview tests and pair programming.

SECURITY NOTE: this executes untrusted code with OS-level limits only (timeout, CPU/file/memory rlimits,
empty environment, temp working dir, process-group kill). That is fine for a course project / dev machine but
NOT a real sandbox. For production run the Django app inside a locked-down container, set
EXEC_WRAPPER="unshare -rn" (no network) or replace `run_code` with a call to Judge0 / Piston / Firecracker.
"""
import os
import shutil
import signal
import subprocess
import sys
import tempfile
import time
from functools import lru_cache

try:
    import resource
except ImportError:
    resource = None

from django.conf import settings

ALIASES = {"py": "python", "python3": "python", "js": "javascript", "node": "javascript", "c++": "cpp",
           "kt": "kotlin", "kotlin": "kotlin", "java": "java", "php": "php", "cpp": "cpp",
           "javascript": "javascript", "python": "python"}
EXT = {"python": "py", "javascript": "js", "cpp": "cpp", "java": "java", "kotlin": "kt", "php": "php"}
IS_WINDOWS = os.name == "nt"


def norm_lang(language):
    return ALIASES.get(str(language).lower().strip(), str(language).lower().strip())


@lru_cache(maxsize=1)
def _java_can_compile():
    if shutil.which("javac"):
        return "javac"
    if shutil.which("java"):
        try:
            out = subprocess.run(["java", "--list-modules"], capture_output=True, text=True, timeout=10).stdout
            if "jdk.compiler" in out:
                return "source"
        except Exception:
            pass
    return None


def _python_tool():
    if IS_WINDOWS:
        # Avoid the Microsoft Store `python3.exe` alias in WindowsApps
        p = shutil.which("python")
        if p and "WindowsApps" not in p:
            return p
        return sys.executable
    return shutil.which("python3") or shutil.which("python")


def _tool(lang):
    return {
        "python": _python_tool(),
        "javascript": shutil.which("node"),
        "cpp": shutil.which("g++") or shutil.which("clang++"),
        "java": _java_can_compile(),
        "kotlin": shutil.which("kotlinc") and shutil.which("java"),
        "php": shutil.which("php"),
    }.get(lang)


def available_languages():
    if settings.EXEC_BACKEND != "local":
        return {l: False for l in EXT}
    return {l: bool(_tool(l)) for l in EXT}


def is_available(language):
    return bool(available_languages().get(norm_lang(language)))


def _limits(lang):
    if resource is None or IS_WINDOWS:
        return None

    def apply():
        os.setsid()
        resource.setrlimit(resource.RLIMIT_CPU, (settings.EXEC_TIMEOUT + 2, settings.EXEC_TIMEOUT + 2))
        resource.setrlimit(resource.RLIMIT_FSIZE, (2 * 1024 * 1024, 2 * 1024 * 1024))
        resource.setrlimit(resource.RLIMIT_CORE, (0, 0))
        if lang in ("python", "cpp", "php"):
            mem = 768 * 1024 * 1024
            resource.setrlimit(resource.RLIMIT_AS, (mem, mem))
    return apply


def _env(workdir):
    env = {
        "PATH": os.environ.get("PATH", "/usr/bin:/bin"),
        "HOME": workdir,
        "TMPDIR": workdir,
        "LANG": "C.UTF-8",
        "PYTHONIOENCODING": "utf-8",
        "PYTHONDONTWRITEBYTECODE": "1",
    }
    if IS_WINDOWS:
        env["TEMP"] = workdir
        env["TMP"] = workdir
        for key in ("SYSTEMROOT", "WINDIR", "COMSPEC", "PATHEXT"):
            if key in os.environ:
                env[key] = os.environ[key]
    return env


def _exec(cmd, lang, workdir, stdin, timeout):
    """Run cmd; return (stdout, stderr, returncode, timed_out, ms). Output goes through files so it cannot flood RAM."""
    out_p, err_p = os.path.join(workdir, ".stdout"), os.path.join(workdir, ".stderr")
    start = time.time()
    timed_out = False
    popen_kwargs = {}
    if IS_WINDOWS:
        popen_kwargs["creationflags"] = subprocess.CREATE_NEW_PROCESS_GROUP
    else:
        popen_kwargs["preexec_fn"] = _limits(lang)

    with open(out_p, "wb") as fo, open(err_p, "wb") as fe:
        proc = subprocess.Popen(
            settings.EXEC_WRAPPER + cmd,
            cwd=workdir,
            stdin=subprocess.PIPE,
            stdout=fo,
            stderr=fe,
            env=_env(workdir),
            **popen_kwargs,
        )
        try:
            proc.communicate(stdin.encode(), timeout=timeout)
        except subprocess.TimeoutExpired:
            timed_out = True
            if IS_WINDOWS:
                try:
                    subprocess.run(["taskkill", "/F", "/T", "/PID", str(proc.pid)], capture_output=True, timeout=5)
                except Exception:
                    proc.kill()
            else:
                try:
                    os.killpg(proc.pid, signal.SIGKILL)
                except ProcessLookupError:
                    pass
            proc.communicate()
        except OSError:
            proc.wait()
    ms = int((time.time() - start) * 1000)
    cap = settings.EXEC_MAX_OUTPUT

    def read(p):
        with open(p, "rb") as f:
            data = f.read(cap + 1)
        txt = data[:cap].decode("utf-8", "replace")
        return txt + ("\n…[output truncated]" if len(data) > cap else "")
    return read(out_p), read(err_p), proc.returncode, timed_out, ms


class Program:
    """Prepare (compile) once, run many times with different stdin."""

    def __init__(self, language, code):
        self.lang = norm_lang(language)
        self.code = code or ""
        self.workdir = None
        self.compile_error = None
        self.run_cmd = None
        self.error = None   # execution unavailable / unsupported
        self.timeout = settings.EXEC_TIMEOUT

    def __enter__(self):
        self.prepare()
        return self

    def __exit__(self, *a):
        if self.workdir:
            shutil.rmtree(self.workdir, ignore_errors=True)

    def prepare(self):
        if settings.EXEC_BACKEND != "local":
            self.error = "Code execution is disabled on this server."
            return
        if self.lang not in EXT:
            self.error = f"Unsupported language: {self.lang}"
            return
        if len(self.code) > settings.EXEC_MAX_CODE:
            self.error = "Code is too large."
            return
        tool = _tool(self.lang)
        if not tool:
            self.error = f"{self.lang} is not installed on this server."
            return
        self.workdir = tempfile.mkdtemp(prefix="cm_run_")
        os.chmod(self.workdir, 0o700)
        L, w = self.lang, self.workdir
        fname = {"java": "Main.java", "kotlin": "Main.kt"}.get(L, f"main.{EXT[L]}")
        with open(os.path.join(w, fname), "w", encoding="utf-8") as f:
            f.write(self.code)
        if L == "python":
            self.run_cmd = [tool, "-I", fname]
        elif L == "javascript":
            self.run_cmd = [tool, fname]
        elif L == "php":
            self.run_cmd = [tool, fname]
        elif L == "cpp":
            out_bin = "main.exe" if IS_WINDOWS else "main"
            self._compile([tool, "-O1", "-std=c++17", fname, "-o", out_bin])
            self.run_cmd = [os.path.join(w, out_bin) if IS_WINDOWS else "./main"]
        elif L == "java":
            if tool == "javac":
                self._compile(["javac", fname])
                self.run_cmd = ["java", "-Xmx256m", "-cp", ".", "Main"]
            else:
                self.run_cmd = ["java", "-Xmx256m", fname]
        elif L == "kotlin":
            self._compile(["kotlinc", fname, "-include-runtime", "-d", "main.jar"], timeout=120)
            self.run_cmd = ["java", "-Xmx256m", "-jar", "main.jar"]

    def _compile(self, cmd, timeout=25):
        out, err, rc, to, _ = _exec(cmd, "compile", self.workdir, "", timeout)
        if to:
            self.compile_error = "Compilation timed out."
        elif rc != 0:
            self.compile_error = (err or out).strip()

    def run(self, stdin=""):
        res = {"stdout": "", "stderr": "", "exit_code": None, "time_ms": 0, "timed_out": False,
               "compile_error": self.compile_error, "unavailable": bool(self.error), "error": self.error}
        if self.error:
            res["stderr"] = self.error
            return res
        if self.compile_error:
            res["stderr"] = self.compile_error
            res["exit_code"] = 1
            return res
        timeout = self.timeout * (3 if self.lang in ("java", "kotlin") else 1)
        out, err, rc, to, ms = _exec(self.run_cmd, self.lang, self.workdir, stdin or "", timeout)
        res.update(stdout=out, stderr=err, exit_code=rc, time_ms=ms, timed_out=to)
        if to:
            res["stderr"] = (err + "\nTime limit exceeded.").strip()
        return res


def run_code(language, code, stdin=""):
    with Program(language, code) as p:
        return p.run(stdin)


def normalize_output(s):
    return "\n".join(line.rstrip() for line in str(s).replace("\r\n", "\n").strip().split("\n"))


def run_tests(language, code, tests):
    """tests: [{"input": str, "expected": str, "hidden": bool}] -> dict(passed, total, results, compile_error, unavailable)"""
    results, passed = [], 0
    with Program(language, code) as p:
        if p.error:
            return {"passed": 0, "total": len(tests), "results": [], "unavailable": True, "error": p.error, "compile_error": None}
        if p.compile_error:
            return {"passed": 0, "total": len(tests), "results": [], "unavailable": False, "compile_error": p.compile_error}
        for t in tests:
            r = p.run(t.get("input", ""))
            ok = (not r["timed_out"]) and r["exit_code"] == 0 and normalize_output(r["stdout"]) == normalize_output(t.get("expected", ""))
            passed += ok
            item = {"passed": ok, "hidden": bool(t.get("hidden")), "time_ms": r["time_ms"], "timed_out": r["timed_out"]}
            if not t.get("hidden"):
                item.update(input=t.get("input", ""), expected=t.get("expected", ""), actual=r["stdout"][:1000],
                            error=(r["stderr"] or "")[:800])
            results.append(item)
    return {"passed": passed, "total": len(tests), "results": results, "unavailable": False, "compile_error": None}