# -*- coding: utf-8 -*-
"""await_marker.py: the ONLY sanctioned way for an agent to wait on a log (2026-09-26).

Why: a Claude waiter (`until grep -q "EVAL\\|Error" out; do sleep 2; done`)
looped for 11 hours. The job it watched had died printing `ERROR` in capitals,
grep was case-sensitive, and the loop had no deadline and never checked
whether the job was still alive. A wait that can only end in success is a stall.

    python tools/await_marker.py LOG "SUCCESS_REGEX" [--deadline 900] [--pid N] [--fail "EXTRA_REGEX"]

--pid is a WINDOWS pid. In Git Bash, `$!` is not one, and wrappers like npx re-exec, so
even /proc/$!/winpid goes stale. Prefer --proc "<command-line regex>" (checked every 10 s).

Always ends, with exactly one verdict line and an exit code:
  0 AWAIT-MATCH      the success pattern appeared
  3 AWAIT-FAIL       a failure signature appeared (Traceback, error, FAILED, BOOTFAIL, exited with code N!=0, ...)
  4 AWAIT-DEADLINE   the deadline passed (default 900 s)
  6 AWAIT-OWNER-GONE --pid was given and that process ended without the success pattern
  5 AWAIT-ERROR      the waiter itself failed (never silent)
Do not pipe the waiter through `| tail`: that hides its exit code. It prints at most ~13 lines anyway.
Matching is case-insensitive. Every 60 s it prints `AWAIT-ALIVE t=… bytes=…`,
so a watcher can see it's alive. The tail of the log follows every verdict.
"""
import ctypes, os, re, sys, time
sys.stdout.reconfigure(encoding='utf-8', errors='replace')   # a cp1252 console crashed the waiter on its own success line (v26.52 ship)

args = sys.argv[1:]
def opt(name, default=None):
    if name in args:
        i = args.index(name); v = args[i + 1]; del args[i:i + 2]; return v
    return default
deadline = float(opt('--deadline', 900))
pid = opt('--pid'); pid = int(pid) if pid else None
extra = opt('--fail')
proc = opt('--proc')   # a command-line regex: the job is alive while any process matches (robust to npx/bash re-exec)
stream = False
if '--stream' in args:
    args.remove('--stream')
    stream = True
if len(args) < 2:
    print(__doc__); sys.exit(2)
log, succ = args[0], re.compile(args[1], re.I | re.M)   # ^ and $ are per line
# case-sensitive where the lowercase word is ordinary output ("failed": 0); case-free where it never is
FAIL = [r'Traceback \(most recent', r'EVAL-BOOTFAIL', r'EVAL-FATAL', r'(?-i:\bFAILED\b)', r'(?-i:ESM-FAIL)', r'exited with code [1-9]', r'(?-i:SyntaxError)', r'(?-i:FATAL)']
if extra: FAIL.append(extra)
fail = re.compile('|'.join(FAIL), re.I | re.M)

def alive(p):
    if os.name == 'nt':   # never os.kill on Windows: signal 0 there TERMINATES the process
        k = ctypes.windll.kernel32; h = k.OpenProcess(0x1000, False, p)   # PROCESS_QUERY_LIMITED_INFORMATION
        if not h: return False
        code = ctypes.c_ulong(); k.GetExitCodeProcess(h, ctypes.byref(code)); k.CloseHandle(h)
        return code.value == 259   # STILL_ACTIVE
    try: os.kill(p, 0); return True
    except OSError: return False

def proc_alive(rx):
    import subprocess
    ps = "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match '%s' -and $_.CommandLine -notmatch 'await_marker|Get-CimInstance' } | Measure-Object | ForEach-Object Count" % rx.replace("'", "''")
    r = subprocess.run(['powershell', '-NoProfile', '-Command', ps], capture_output=True, text=True)
    try: return int(r.stdout.strip() or 0) > 0
    except ValueError: return True   # never call a job dead on a parse hiccup

def read():
    try:
        with open(log, encoding='utf-8', errors='replace') as f: return f.read()
    except OSError: return ''

def finish(code, verdict, text):
    print(f'{verdict} t={time.time() - t0:.0f}s log={log}')
    print('\n'.join(text.splitlines()[-12:])[-3000:])
    sys.exit(code)

t0 = time.time(); beat = t0
if proc and not proc_alive(proc):
    print(f'AWAIT-ERROR --proc {proc!r} matches no running process at start'); sys.exit(5)
if pid and not alive(pid):   # a pid that never existed is a caller bug, not a verdict (Git Bash `$!` is an MSYS pid)
    print(f'AWAIT-ERROR --pid {pid} is not a live Windows process at start. In Git Bash use --pid $(cat /proc/$!/winpid)'); sys.exit(5)
def main():
    global beat
    last_len = 0
    if stream:
        init_txt = read()
        last_len = len(init_txt)
    while True:
        txt = read()
        if stream and len(txt) > last_len:
            new_chunk = txt[last_len:]
            for line in new_chunk.splitlines():
                if line.strip():
                    print(f'[RELAY] {line.strip()}', flush=True)
            last_len = len(txt)
        if fail.search(txt): finish(3, 'AWAIT-FAIL', txt)    # failure FIRST: "EVAL" is a prefix of "EVAL-FATAL" (a real false success, 2026-09-26)
        if succ.search(txt): finish(0, 'AWAIT-MATCH', txt)
        gone = (pid and not alive(pid)) or (proc and time.time() - globals().get('_pt', 0) > 10 and not (globals().__setitem__('_pt', time.time()) or proc_alive(proc)))
        if gone:
            time.sleep(2); txt = read()   # the last lines may land just after exit
            if succ.search(txt): finish(0, 'AWAIT-MATCH', txt)
            finish(6, 'AWAIT-OWNER-GONE', txt)
        if time.time() - t0 > deadline: finish(4, 'AWAIT-DEADLINE', txt)
        if time.time() - beat > 60:
            beat = time.time(); print(f'AWAIT-ALIVE t={beat - t0:.0f}s bytes={len(txt)}', flush=True)
        time.sleep(2)

try:
    main()
except SystemExit:
    raise
except BaseException as e:   # the waiter itself must never die without a verdict
    print(f'AWAIT-ERROR {type(e).__name__}: {e}'); sys.exit(5)
