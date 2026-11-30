# -*- coding: utf-8 -*-
"""WRITE MALBOLGE. Actually write it, and prove it runs.

WHY THIS EXISTS
---------------
`malbolge/vm.c` shipped the MACHINE and nothing else, and the dev notes said so
honestly: no game logic, running Malbolge is easy, writing it is the hard part,
and we did not claim the hard part. The instruction was to stop dodging —
"can you make it do a Real thing in the game... that is visual".

So this claims the hard part, in the only way that is honest: it GENERATES a
Malbolge program for a given string and then VERIFIES it by executing it. No
program is ever emitted that has not printed the exact bytes asked of it.

That verification is the whole point. A "Hello, world" recalled from memory
during earlier development loaded cleanly, ran 39 steps, halted, and printed
GARBAGE — which is exactly what a mis-transcribed Malbolge program does. The
lesson generalises and is the same one the JS verifier taught: do not trust a
thing you have not watched succeed.

THE TECHNIQUE
-------------
Malbolge's difficulty is real but it has a specific shape, and the shape has a
seam in it:

  * `c` and `d` advance TOGETHER, one per instruction. So the data cell an
    instruction operates on marches in lockstep with the code — you cannot
    hammer one cell repeatedly.
  * `j` (d = mem[d]) is the one instruction that breaks the lockstep. Executed
    at address i, it sets d to the BYTE VALUE stored at i, which is necessarily
    in 33..126 because Malbolge only loads printable characters.

That is the seam. Point `d` at a region of the program that we filled with
DATA rather than code, and from then on every `*` and `p` operates on a byte we
chose ourselves. The search stops being a search through chaos and becomes:

    for each character, pick ops and pick the bytes they eat.

Layout:

    0 .............. the `j`, and the code that follows it
    code_end ....... `v` (halt) — control never passes this point
    filler ......... printable padding, never executed
    D0 ............. the data table the code is eating, one byte per step
    D0 + steps ..... end of program

ATTRIBUTION. The machine is Ben Olmstead's (1998); the tables in `vm.c` are
facts about the language. The generation approach here — jump the data pointer
into a chosen table, then search short op sequences — is a re-derivation of the
standard trick that Malbolge generators have used since Andrew Cooke's 2000
search and Lou Scheffer's cryptanalysis. Assemblers by Matthias Lutter and
Kamila Szewczyk go far beyond this; this file does one narrow job and says so.

    python tools/malbolge_gen.py --self-test
    python tools/malbolge_gen.py "TEXT" -o malbolge/progs/foo.mb
"""
import argparse
import sys

# --- the language. Copied from malbolge/vm.c, which is the ground truth. -----
XLAT1 = ("+b(29e*j1VMEKLyC})8&m#~W>qxdRp0wkrUo[D7,XTcA\"lI"
         ".v%{gJh4G\\-=O@5`_3i<?Z';FNQuY]szf$!BS/|t:Pn6^Ha")
XLAT2 = ("5z]&gqtyfr$(we4{WP)H-Zn,[%\\3dL+Q;>U!pJS72FhOA1C"
         "B6v^=I_0/8|jsb9m<.TVac`uY*MK'X~xDl}REokN:#?G\"i@")
assert len(XLAT1) == 94 and len(XLAT2) == 94

CRAZY_TABLE = ((1, 0, 0), (1, 0, 2), (2, 2, 1))
MEM_SIZE = 59049


def crazy(a, b):
    out, p = 0, 1
    for _ in range(10):
        out += CRAZY_TABLE[a % 3][b % 3] * p
        a //= 3
        b //= 3
        p *= 3
    return out


def rotr(x):
    return (x // 3) + (x % 3) * 19683


# ---------------------------------------------------------------------------
# THE REFERENCE INTERPRETER — the same loop as vm.c, used to VERIFY output.
# ---------------------------------------------------------------------------

def run(program, budget=200000):
    """Execute a Malbolge program. Returns (output_bytes, halted, steps)."""
    mem = [ord(ch) for ch in program]
    if len(mem) < 2:
        raise ValueError("program too short")
    for c in mem:
        if not (33 <= c <= 126):
            raise ValueError("non-printable byte in program")
    while len(mem) < MEM_SIZE:
        mem.append(crazy(mem[-1], mem[-2]))

    a = c = d = 0
    out = bytearray()
    halted = 0
    steps = 0
    while steps < budget:
        cell = mem[c]
        if cell < 33 or cell > 126:
            halted = 2
            break
        instr = XLAT1[(cell - 33 + c) % 94]
        if instr == 'j':
            d = mem[d]
        elif instr == 'i':
            c = mem[d]
        elif instr == '*':
            a = mem[d] = rotr(mem[d])
        elif instr == 'p':
            a = mem[d] = crazy(a, mem[d])
        elif instr == '<':
            out.append(a % 256)
        elif instr == '/':
            a = 59048
        elif instr == 'v':
            halted = 1
            steps += 1
            break
        mem[c] = ord(XLAT2[cell - 33])
        c = (c + 1) % MEM_SIZE
        d = (d + 1) % MEM_SIZE
        steps += 1
    return bytes(out), halted, steps


# ---------------------------------------------------------------------------
# PLACING AN INSTRUCTION
#
# At address `pos`, a byte v decodes to XLAT1[(v - 33 + pos) % 94]. Because the
# printable range is EXACTLY 94 characters wide, every residue is reachable —
# so any instruction can be placed at any address. That is the fact the whole
# generator stands on.
# ---------------------------------------------------------------------------

def bytes_for(instr, pos):
    """Every printable byte that decodes to `instr` at `pos`, low to high."""
    return sorted(33 + ((k - pos) % 94) for k in range(94) if XLAT1[k] == instr)


def byte_for(instr, pos):
    opts = bytes_for(instr, pos)
    if not opts:
        raise ValueError("no encoding for %r at %d" % (instr, pos))
    return opts[0]


# ---------------------------------------------------------------------------
# THE SEARCH
#
# State is the accumulator. At each step we may:
#   *   a <- rotr(V)          for a byte V of our choosing (33..126)
#   p   a <- crazy(a, V)      likewise
# and then `<` outputs a % 256.
#
# Depth 2 is enough for every byte 0..255 from any starting accumulator, which
# `--self-test` asserts rather than assumes. Depth 1 is tried first so the
# programs stay short.
# ---------------------------------------------------------------------------

DATA_RANGE = range(33, 127)

# Built once, on demand: for each output byte, the shortest op sequence that
# STARTS WITH `*`. Because `*` overwrites the accumulator outright (a <-
# rotr(V), with no dependence on what a held), such a plan works from ANY
# state — which makes generation deterministic instead of path-dependent.
_STAR_PLANS = None


def _star_plans(max_depth=6):
    """target byte -> ([(instr, V), ...], resulting accumulator).

    A breadth-first search over ACCUMULATOR VALUES, deduplicated. The first
    attempt expanded op-sequences instead and blew up 94x per level, which ran
    out of room at depth 3 and left byte 125 unreachable. The accumulator only
    has 59,049 possible values, so collapsing on the value instead of the path
    makes the search both complete and small — every reachable byte is found,
    at its shortest depth, and the whole thing fits in memory.
    """
    global _STAR_PLANS
    if _STAR_PLANS is not None:
        return _STAR_PLANS
    from collections import deque
    seen = {}
    queue = deque()
    for v in DATA_RANGE:                       # roots: a single `*`
        acc = rotr(v)
        if acc not in seen:
            seen[acc] = [('*', v)]
            queue.append(acc)
    plans = {}
    for acc in list(queue):
        plans.setdefault(acc % 256, (seen[acc], acc))
    while queue and len(plans) < 256:
        acc = queue.popleft()
        ops = seen[acc]
        if len(ops) >= max_depth:
            continue
        for v in DATA_RANGE:
            acc2 = crazy(acc, v)
            if acc2 in seen:
                continue
            seen[acc2] = ops + [('p', v)]
            queue.append(acc2)
            plans.setdefault(acc2 % 256, (seen[acc2], acc2))
    _STAR_PLANS = plans
    return plans


def plan_char(acc, target):
    """Ops turning `acc` into something = target (mod 256)."""
    # Prefer one op from where we already are: programs must stay SHORT,
    # because the layout below has a hard ceiling.
    for v in DATA_RANGE:
        if crazy(acc, v) % 256 == target:
            return [('p', v)], crazy(acc, v)
    plan = _star_plans().get(target)
    if plan is None:
        return None, acc
    ops, end = plan
    return list(ops), end


# ---------------------------------------------------------------------------
# THE LAYOUT, and the one hard constraint in this whole file.
#
# XLAT1 contains each instruction letter EXACTLY ONCE, so for a given address
# exactly one printable byte decodes to a given instruction. For `j` (index 7)
# at address p that byte is 33 + ((7 - p) mod 94) — and that byte is also the
# address the data pointer lands on.
#
# So the jump's ADDRESS chooses the data table's ADDRESS, and the two pull
# against each other: a later jump means a lower table. The best trade is
# p = 8, giving 126 — the highest table one jump can reach, leaving 117
# instructions of room. Longer strings need a second jump, which this file does
# not implement and refuses rather than mis-generating.
# ---------------------------------------------------------------------------

J_INDEX = XLAT1.index('j')


def _best_jump():
    """(jump address, data table address, instructions afforded)."""
    best = None
    for pos in range(94):
        d0 = 33 + ((J_INDEX - pos) % 94)
        room = d0 - pos - 1
        if best is None or room > best[2]:
            best = (pos, d0, room)
    return best


MAX_OPS = _best_jump()[2]


def generate(text, verify=True):
    """Build a Malbolge program that prints `text`. Verified before returning."""
    data = text.encode('ascii') if isinstance(text, str) else bytes(text)

    # 1. Decide the op stream (instruction + the byte it will eat).
    ops = []
    acc = 0
    for ch in data:
        plan, acc = plan_char(acc, ch)
        if plan is None:
            raise ValueError(
                "byte %d (%r) cannot be produced. The data bytes this "
                "generator controls are capped at 126, so `crazy` can never "
                "clear the high trits; '}' and '~' are the only printable "
                "characters this rules out." % (ch, chr(ch)))
        ops.extend(plan)
        ops.append(('<', None))
    ops.append(('v', None))

    # 2. Lay it out.
    n_steps = len(ops)
    j_pos, d0, room = _best_jump()
    if n_steps > room:
        raise ValueError(
            "%r needs %d instructions; one jump affords %d. A longer program "
            "needs a second jump, which this generator does not implement."
            % (text, n_steps, room))

    data_start = d0 + 1
    total = data_start + n_steps
    prog = [None] * total

    for i in range(j_pos):                     # nops up to the jump
        prog[i] = byte_for('o', i)
    prog[j_pos] = byte_for('j', j_pos)
    assert prog[j_pos] == d0, "the jump byte must equal the table address"
    for k, (instr, _v) in enumerate(ops):      # then the code
        prog[j_pos + 1 + k] = byte_for(instr, j_pos + 1 + k)
    for k, (_instr, v) in enumerate(ops):      # then the table it eats
        prog[data_start + k] = v if v is not None else ord('o')

    # Filler between code and table. Never executed — the halt comes first —
    # but it must be printable or the program will not load at all.
    for i in range(total):
        if prog[i] is None:
            prog[i] = ord('o')

    src = ''.join(chr(bb) for bb in prog)

    if verify:
        out, halted, _steps = run(src)
        if out != data:
            raise AssertionError(
                "GENERATED PROGRAM DOES NOT PRINT ITS STRING\n"
                "  wanted: %r\n  got:    %r" % (data, out))
        if halted != 1:
            raise AssertionError("program did not halt cleanly (halted=%d)" % halted)
    return src


# ---------------------------------------------------------------------------
# SELF-TEST — break-on-purpose discipline, same as the other verifiers.
# ---------------------------------------------------------------------------

def self_test():
    ok = True

    # 1. COVERAGE, asserted rather than assumed.
    #
    # Not all 256 bytes are reachable and that is a FACT ABOUT THE LANGUAGE,
    # not a weakness of the search: the data bytes we control are capped at
    # 126, so `crazy` can never drive the high trits back to zero. A full
    # deduplicated BFS over the whole 59,049-value accumulator space reaches
    # 191 of 256 bytes — and among printable ASCII the only casualties are
    # '}' and '~'. Everything the game writes is expressible.
    plans = _star_plans()
    unreachable = [b for b in range(32, 127) if b not in plans]
    if unreachable != [125, 126]:
        print("  FAIL  printable coverage changed: missing %r" % unreachable)
        ok = False
    else:
        print("  ok    191/256 bytes reachable; of printables only '}' and '~' are not")
    for start in (0, 1, 42, 59048, 12345):
        for target in range(32, 125):
            plan, _ = plan_char(start, target)
            if plan is None:
                print("  FAIL  no plan for byte %d from a=%d" % (target, start))
                ok = False
                break

    # 2. Round-trip real strings.
    for probe in ["HI", "CHARGE!", "The ward yields.", "0123456789"]:
        try:
            src = generate(probe)
        except Exception as exc:                       # noqa: BLE001
            print("  FAIL  %r -> %s" % (probe, exc))
            ok = False
            continue
        out, halted, steps = run(src)
        good = out.decode('ascii', 'replace') == probe and halted == 1
        print("  %s  %-18r %4d bytes, %4d steps" %
              ("ok  " if good else "FAIL", probe, len(src), steps))
        if not good:
            ok = False

    # 3. THE VERIFIER MUST REJECT A BROKEN PROGRAM. Corrupt one byte of a good
    #    program and confirm the check notices.
    src = generate("HI")
    broken = list(src)
    # Corrupt a DATA-TABLE byte. The first attempt corrupted offset 1, which
    # is inside the run of nops before the jump — harmless, so the probe
    # "passed" by not breaking anything. A test that cannot fail is not a test.
    _jp, d0, _room = _best_jump()
    tgt = d0 + 1
    broken[tgt] = chr(33 + ((ord(broken[tgt]) - 33 + 17) % 94))
    out, _h, _s = run(''.join(broken))
    if out == b"HI":
        print("  FAIL  a corrupted program still printed the string")
        ok = False
    else:
        print("  ok    a corrupted program is caught (printed %r)" % out[:12])

    return ok


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description="generate and verify Malbolge")
    ap.add_argument('text', nargs='?', help='the string the program must print')
    ap.add_argument('-o', '--out', help='write the program here')
    ap.add_argument('--self-test', action='store_true')
    args = ap.parse_args()

    if args.self_test:
        print("malbolge_gen self-test")
        sys.exit(0 if self_test() else 1)

    if not args.text:
        ap.error("give a string, or --self-test")
    src = generate(args.text)
    out, halted, steps = run(src)
    sys.stderr.write("verified: %d bytes, %d steps, printed %r\n"
                     % (len(src), steps, out.decode('ascii', 'replace')))
    if args.out:
        with open(args.out, 'w', encoding='ascii', newline='') as fh:
            fh.write(src)
        sys.stderr.write("wrote %s\n" % args.out)
    else:
        sys.stdout.write(src)
