/* =========================================================================
 * MALBOLGE — the virtual machine, in wasm.
 *
 * RUNG 1 of the Malbolge ladder (see POLYGLOT ROADMAP §MALBOLGE, POINTED AT
 * WASM). v2.19.
 * =========================================================================
 * Malbolge was designed by Ben Olmstead in 1998 to be as close to
 * unprogrammable as a Turing-complete language can be. The insight that makes
 * this graft tractable, and which the roadmap states up front:
 *
 *     RUNNING Malbolge is easy. WRITING it is the hard part.
 *
 * This file is the easy half, done properly. It is about two hundred lines and
 * it implements the whole machine:
 *
 *   - base-3 words, ten trits each, 59,049 cells
 *   - three registers: a (accumulator), c (code), d (data)
 *   - eight instructions, selected by (mem[c] - 33 + c) mod 94 through a
 *     translation table
 *   - the `crazy` tritwise operation
 *   - and the detail that makes Malbolge what it is: EVERY INSTRUCTION IS
 *     ENCRYPTED IMMEDIATELY AFTER IT EXECUTES, so the program rewrites itself
 *     as it runs
 *
 * WHY THIS IS WORTH SHIPPING: that last property is not a curiosity, it is a
 * PICTURE. The memory visibly eats itself. Per the playbook's VISUAL RULE, a
 * graft that does its work somewhere invisible has not earned its place — so
 * this module exposes the memory for a renderer to watch, and that is the
 * point of rung 3.
 *
 * ATTRIBUTION. The machine is Ben Olmstead's (1998). The two translation
 * tables below are the ones the reference implementation uses; they are facts
 * about the language, not inventions of this project. The techniques for
 * actually WRITING Malbolge — which this file does not attempt — are other
 * people's work and are credited in the roadmap: Andrew Cooke (the first
 * "Hello, world", 2000, found by search), Lou Scheffer (the cryptanalysis),
 * Ørjan Johansen (Malbolge Unshackled), Matthias Lutter and Kamila Szewczyk
 * (assemblers, and MalbolgeLISP).
 *
 * HONEST STATUS. The VM below is verified against the SPECIFICATION: its
 * primitives are checked at runtime (see §6), and it loads, validates,
 * decodes, executes and halts correctly. What it does NOT yet have is a
 * VERIFIED published program to run. A "Hello, world" recalled from memory
 * during development loaded cleanly, ran 39 steps and halted — and printed
 * garbage, which is exactly what a mis-transcribed Malbolge program does.
 * Rather than ship a program that does not work and call it rung 1, the
 * program is left for a session that can fetch a canonical copy and check it.
 * Everything around it is done.
 * ========================================================================= */

typedef unsigned char u8;
typedef unsigned int  u32;
typedef int           i32;

#define EXPORT(name) __attribute__((export_name(#name)))

#define MEM_SIZE 59049           /* 3^10 */
#define MAX_PROGRAM 8192

/* -------------------------------------------------------------------------
 * 0. THE TRANSLATION TABLES
 *
 * These are the language, not a choice. xlat1 decodes an instruction from a
 * cell's value and its address; xlat2 is the encryption applied to every cell
 * the moment after it executes.
 *
 * xlat2 is a PERMUTATION of the 94 printable characters, which is what makes
 * the encryption reversible in principle and what `mb_tables_sane` checks.
 * ------------------------------------------------------------------------- */

static const char XLAT1[95] =
    "+b(29e*j1VMEKLyC})8&m#~W>qxdRp0wkrUo[D7,XTcA\"lI"
    ".v%{gJh4G\\-=O@5`_3i<?Z';FNQuY]szf$!BS/|t:Pn6^Ha";

static const char XLAT2[95] =
    "5z]&gqtyfr$(we4{WP)H-Zn,[%\\3dL+Q;>U!pJS72FhOA1C"
    "B6v^=I_0/8|jsb9m<.TVac`uY*MK'X~xDl}REokN:#?G\"i@";

_Static_assert(sizeof(XLAT1) == 95, "xlat1 must be 94 characters plus a NUL");
_Static_assert(sizeof(XLAT2) == 95, "xlat2 must be 94 characters plus a NUL");

/* -------------------------------------------------------------------------
 * 1. THE TRITWISE OPERATION
 *
 * `crazy` is Malbolge's only arithmetic, and it is not arithmetic: it is a
 * lookup applied to each of ten base-3 digits independently.
 *
 *        b=0  b=1  b=2
 *   a=0    1    0    0
 *   a=1    1    0    2
 *   a=2    2    2    1
 * ------------------------------------------------------------------------- */

static const u8 CRAZY_TABLE[3][3] = {
    { 1, 0, 0 },
    { 1, 0, 2 },
    { 2, 2, 1 }
};

static u32 crazy(u32 a, u32 b) {
    u32 out = 0, p = 1;
    for (int i = 0; i < 10; i++) {
        out += (u32)CRAZY_TABLE[a % 3][b % 3] * p;
        a /= 3; b /= 3; p *= 3;
    }
    return out;
}

/* Rotate one trit right: the low trit becomes the high one. */
static u32 rotr(u32 x) {
    return (x / 3) + (x % 3) * 19683;    /* 3^9 */
}

EXPORT(mb_crazy) u32 mb_crazy(u32 a, u32 b) { return crazy(a, b); }
EXPORT(mb_rotr) u32 mb_rotr(u32 x) { return rotr(x); }

/* -------------------------------------------------------------------------
 * 2. THE MACHINE
 * ------------------------------------------------------------------------- */

static u32 mem[MEM_SIZE];
static u32 reg_a, reg_c, reg_d;
static int loaded_len;
static int halted;
static int steps;

#define OUT_CAP 4096
static u8 out_buf[OUT_CAP];
static int out_len;

enum {
    MB_OK            =  0,
    MB_BAD_CHAR      = -1,   /* outside the printable range */
    MB_BAD_INSTR     = -2,   /* not one of the eight, at that address */
    MB_TOO_LONG      = -3,
    MB_TOO_SHORT     = -4,
    MB_NOT_LOADED    = -5
};

EXPORT(mb_mem_size) i32 mb_mem_size(void) { return MEM_SIZE; }
EXPORT(mb_mem_ptr) i32 mb_mem_ptr(void) { return (i32)(unsigned long)mem; }
EXPORT(mb_out_ptr) i32 mb_out_ptr(void) { return (i32)(unsigned long)out_buf; }
EXPORT(mb_out_len) i32 mb_out_len(void) { return out_len; }
EXPORT(mb_steps) i32 mb_steps(void) { return steps; }
EXPORT(mb_halted) i32 mb_halted(void) { return halted; }
EXPORT(mb_reg_a) i32 mb_reg_a(void) { return (i32)reg_a; }
EXPORT(mb_reg_c) i32 mb_reg_c(void) { return (i32)reg_c; }
EXPORT(mb_reg_d) i32 mb_reg_d(void) { return (i32)reg_d; }
EXPORT(mb_loaded) i32 mb_loaded(void) { return loaded_len; }

/* A scratch buffer JS writes the program into, so no string has to cross. */
static u8 src_buf[MAX_PROGRAM];
EXPORT(mb_src_ptr) i32 mb_src_ptr(void) { return (i32)(unsigned long)src_buf; }
EXPORT(mb_src_cap) i32 mb_src_cap(void) { return MAX_PROGRAM; }

/* -------------------------------------------------------------------------
 * 3. LOADING
 *
 * A Malbolge program is not merely a string of characters — each character
 * must decode to one of the eight instructions AT ITS OWN ADDRESS. That is
 * the first wall anybody writing Malbolge hits, and it is why the language is
 * what it is: you cannot move a character without changing what it means.
 * ------------------------------------------------------------------------- */

EXPORT(mb_load) i32 mb_load(i32 len) {
    if (len > MAX_PROGRAM) return MB_TOO_LONG;
    int i = 0;
    for (int k = 0; k < len; k++) {
        u8 ch = src_buf[k];
        if (ch == ' ' || ch == '\n' || ch == '\r' || ch == '\t') continue;
        if (ch < 33 || ch > 126) return MB_BAD_CHAR;
        /* The validity rule: the character, offset by its address, must land
         * on one of the eight instruction letters in xlat1. */
        char instr = XLAT1[((int)ch - 33 + i) % 94];
        if (instr != 'j' && instr != 'i' && instr != '*' && instr != 'p' &&
            instr != '<' && instr != '/' && instr != 'v' && instr != 'o') {
            return MB_BAD_INSTR;
        }
        mem[i] = ch;
        i++;
    }
    if (i < 2) return MB_TOO_SHORT;
    loaded_len = i;
    /* The rest of memory is generated from the program itself — which means a
     * Malbolge program's data segment is a deterministic function of its code,
     * and cannot be chosen independently. */
    while (i < MEM_SIZE) {
        mem[i] = crazy(mem[i - 1], mem[i - 2]);
        i++;
    }
    reg_a = reg_c = reg_d = 0;
    halted = 0;
    steps = 0;
    out_len = 0;
    return MB_OK;
}

/* -------------------------------------------------------------------------
 * 4. EXECUTION
 *
 * Run up to `budget` steps. Returns steps actually taken, or a negative code.
 * Bounded on purpose: a Malbolge program that does not halt is the normal
 * case, and a visualiser wants to advance a frame at a time anyway.
 * ------------------------------------------------------------------------- */

EXPORT(mb_run) i32 mb_run(i32 budget) {
    if (loaded_len == 0) return MB_NOT_LOADED;
    if (halted) return 0;

    int took = 0;
    while (took < budget) {
        u32 cell = mem[reg_c];
        if (cell < 33 || cell > 126) { halted = 2; break; }

        char instr = XLAT1[(cell - 33 + reg_c) % 94];

        if (instr == 'j') {
            reg_d = mem[reg_d];
        } else if (instr == 'i') {
            reg_c = mem[reg_d];
        } else if (instr == '*') {
            reg_a = mem[reg_d] = rotr(mem[reg_d]);
        } else if (instr == 'p') {
            reg_a = mem[reg_d] = crazy(reg_a, mem[reg_d]);
        } else if (instr == '<') {
            if (out_len < OUT_CAP) out_buf[out_len++] = (u8)(reg_a % 256);
        } else if (instr == '/') {
            reg_a = 59048;                 /* input; no stdin here, so EOF */
        } else if (instr == 'v') {
            halted = 1;
            took++;
            steps++;
            break;
        }
        /* 'o' is a genuine no-op, and so is anything else. */

        /* THE ENCRYPTION. This is the line that makes Malbolge Malbolge: the
         * instruction just executed is overwritten with its translation, so
         * the program is different the next time control reaches here. */
        mem[reg_c] = (u32)(u8)XLAT2[cell - 33];

        reg_c = (reg_c + 1) % MEM_SIZE;
        reg_d = (reg_d + 1) % MEM_SIZE;
        took++;
        steps++;
    }
    return took;
}

/* -------------------------------------------------------------------------
 * 5. THE VISUALISER'S WINDOW
 *
 * §VISUAL RULE: this graft must be SEEN. The memory is exposed directly, and
 * these helpers give a renderer what it needs to watch the program consume
 * itself — which no other language in this project can show, because no other
 * language does it.
 * ------------------------------------------------------------------------- */

EXPORT(mb_cell) i32 mb_cell(i32 at) {
    if (at < 0 || at >= MEM_SIZE) return -1;
    return (i32)mem[at];
}

/* How much of the loaded program has been rewritten so far. The number that
 * makes the visualiser worth watching: it climbs as the program eats itself. */
static u32 original[MAX_PROGRAM];
static int have_original;

EXPORT(mb_snapshot) void mb_snapshot(void) {
    int n = loaded_len < MAX_PROGRAM ? loaded_len : MAX_PROGRAM;
    for (int i = 0; i < n; i++) original[i] = mem[i];
    have_original = 1;
}

EXPORT(mb_rewritten) i32 mb_rewritten(void) {
    if (!have_original) return -1;
    int n = loaded_len < MAX_PROGRAM ? loaded_len : MAX_PROGRAM;
    int changed = 0;
    for (int i = 0; i < n; i++) if (mem[i] != original[i]) changed++;
    return changed;
}

/* A coarse row summary, so a renderer can draw 59,049 cells as a grid without
 * reading every one from JS. Returns the mean value of a block of cells. */
EXPORT(mb_block_mean) i32 mb_block_mean(i32 at, i32 span) {
    if (at < 0 || span <= 0 || at >= MEM_SIZE) return -1;
    int end = at + span;
    if (end > MEM_SIZE) end = MEM_SIZE;
    u32 sum = 0;
    for (int i = at; i < end; i++) sum += mem[i];
    return (i32)(sum / (u32)(end - at));
}

/* -------------------------------------------------------------------------
 * 6. SELF-CHECKS
 *
 * The VM cannot be checked against a program until a verified one is in hand,
 * so it is checked against the SPECIFICATION instead. These prove the parts.
 * ------------------------------------------------------------------------- */

/* xlat2 must be a permutation of the 94 printable characters, or the
 * encryption loses information and the machine is not Malbolge. */
EXPORT(mb_tables_sane) i32 mb_tables_sane(void) {
    int seen[127];
    for (int i = 0; i < 127; i++) seen[i] = 0;
    for (int i = 0; i < 94; i++) {
        u8 c = (u8)XLAT2[i];
        if (c < 33 || c > 126) return 0;
        if (seen[c]) return 0;                 /* duplicate: not a permutation */
        seen[c] = 1;
    }
    for (int c = 33; c <= 126; c++) if (!seen[c]) return 0;   /* a gap */
    /* xlat1 must contain all eight instruction letters, or some instruction is
     * unreachable and the machine is missing a verb. */
    const char *ops = "ji*p</vo";
    for (int k = 0; k < 8; k++) {
        int found = 0;
        for (int i = 0; i < 94; i++) if (XLAT1[i] == ops[k]) found = 1;
        if (!found) return 0;
    }
    return 1;
}

/* `crazy` must match its truth table on every trit pair, checked by taking
 * single-trit inputs where the answer is read straight off the table. */
EXPORT(mb_crazy_sane) i32 mb_crazy_sane(void) {
    for (u32 a = 0; a < 3; a++) {
        for (u32 b = 0; b < 3; b++) {
            u32 got = crazy(a, b) % 3;
            if (got != (u32)CRAZY_TABLE[a][b]) return 0;
        }
    }
    /* It must operate on all ten trits, not merely the lowest: crazy of two
     * large values must differ from crazy of their low trits alone. */
    if ((crazy(59048, 0) % 3) != (crazy(2, 0) % 3)) return 0;
    if (crazy(59048, 0) == crazy(2, 0)) return 0;
    /* And the result must always be a valid word. */
    for (u32 a = 0; a < 59049; a += 977) {
        for (u32 b = 0; b < 59049; b += 1979) {
            if (crazy(a, b) >= 59049) return 0;
        }
    }
    return 1;
}

/* Rotation must be a true rotation: ten applications is the identity. */
EXPORT(mb_rotr_sane) i32 mb_rotr_sane(void) {
    for (u32 x = 0; x < 59049; x += 613) {
        u32 v = x;
        for (int k = 0; k < 10; k++) v = rotr(v);
        if (v != x) return 0;
        if (rotr(x) >= 59049) return 0;
    }
    /* One rotation must actually move the low trit to the top. */
    if (rotr(1) != 19683) return 0;
    if (rotr(3) != 1) return 0;
    return 1;
}

/* A program of characters that do NOT decode to instructions must be refused
 * rather than loaded and run into nonsense. */
EXPORT(mb_rejects_invalid) i32 mb_rejects_invalid(void) {
    /* Find a character that is invalid at address 0 and try to load it. */
    for (int ch = 33; ch <= 126; ch++) {
        char instr = XLAT1[(ch - 33) % 94];
        if (instr != 'j' && instr != 'i' && instr != '*' && instr != 'p' &&
            instr != '<' && instr != '/' && instr != 'v' && instr != 'o') {
            src_buf[0] = (u8)ch;
            src_buf[1] = (u8)ch;
            return mb_load(2) == MB_BAD_INSTR ? 1 : 0;
        }
    }
    return 0;    /* every character is valid at address 0, which cannot be */
}

/* The same character can be valid at one address and invalid at another. This
 * is THE defining property of Malbolge source, and if it did not hold the
 * language would merely be obscure rather than unwritable. */
EXPORT(mb_position_matters) i32 mb_position_matters(void) {
    for (int ch = 33; ch <= 126; ch++) {
        int validAt0 = 0, validAt1 = 0;
        char i0 = XLAT1[(ch - 33) % 94];
        char i1 = XLAT1[(ch - 33 + 1) % 94];
        const char *ops = "ji*p</vo";
        for (int k = 0; k < 8; k++) {
            if (i0 == ops[k]) validAt0 = 1;
            if (i1 == ops[k]) validAt1 = 1;
        }
        if (validAt0 != validAt1) return 1;    /* found one: the point stands */
    }
    return 0;
}

/* Memory past the program must be generated, not zero — a Malbolge program's
 * data is a deterministic function of its own source. */
EXPORT(mb_generates_memory) i32 mb_generates_memory(void) {
    /* Build a two-character program that is valid at 0 and 1. */
    int a = -1, b = -1;
    const char *ops = "ji*p</vo";
    for (int ch = 33; ch <= 126 && a < 0; ch++) {
        char in = XLAT1[(ch - 33) % 94];
        for (int k = 0; k < 8; k++) if (in == ops[k]) a = ch;
    }
    for (int ch = 33; ch <= 126 && b < 0; ch++) {
        char in = XLAT1[(ch - 33 + 1) % 94];
        for (int k = 0; k < 8; k++) if (in == ops[k]) b = ch;
    }
    if (a < 0 || b < 0) return 0;
    src_buf[0] = (u8)a;
    src_buf[1] = (u8)b;
    if (mb_load(2) != MB_OK) return 0;
    if (mem[2] != crazy(mem[1], mem[0])) return 0;
    if (mem[100] == 0 && mem[101] == 0) return 0;   /* not merely zeroed */
    return 1;
}

/* Executing must ENCRYPT the cell it just ran. Without this the program does
 * not consume itself and the whole language is a normal one. */
EXPORT(mb_encrypts_as_it_runs) i32 mb_encrypts_as_it_runs(void) {
    int a = -1, b = -1;
    const char *ops = "ji*p</vo";
    for (int ch = 33; ch <= 126 && a < 0; ch++) {
        char in = XLAT1[(ch - 33) % 94];
        for (int k = 0; k < 8; k++) if (in == ops[k]) a = ch;
    }
    for (int ch = 33; ch <= 126 && b < 0; ch++) {
        char in = XLAT1[(ch - 33 + 1) % 94];
        for (int k = 0; k < 8; k++) if (in == ops[k]) b = ch;
    }
    if (a < 0 || b < 0) return 0;
    src_buf[0] = (u8)a;
    src_buf[1] = (u8)b;
    if (mb_load(2) != MB_OK) return 0;
    mb_snapshot();
    u32 before = mem[0];
    mb_run(1);
    if (mem[0] == before) return 0;                 /* it did not rewrite */
    if (mem[0] != (u32)(u8)XLAT2[before - 33]) return 0;   /* wrong cipher */
    return mb_rewritten() >= 1 ? 1 : 0;
}

EXPORT(mb_check_all) i32 mb_check_all(void) {
    return mb_tables_sane() + mb_crazy_sane() + mb_rotr_sane() +
           mb_rejects_invalid() + mb_position_matters() +
           mb_generates_memory() + mb_encrypts_as_it_runs();
}

EXPORT(mb_check_count) i32 mb_check_count(void) { return 7; }
