"""Per-request in-memory SQLite playground."""
import sqlite3
import time

DATASETS = {
    "students": """
CREATE TABLE students(id INTEGER PRIMARY KEY, name TEXT, age INTEGER, city TEXT);
CREATE TABLE courses(id INTEGER PRIMARY KEY, title TEXT, language TEXT);
CREATE TABLE enrollments(student_id INTEGER, course_id INTEGER, score INTEGER);
INSERT INTO students VALUES (1,'Amina',21,'Algiers'),(2,'Karim',24,'Oran'),(3,'Lina',19,'Algiers'),(4,'Yacine',22,'Constantine'),(5,'Sara',20,'Annaba');
INSERT INTO courses VALUES (1,'Python Basics','Python'),(2,'Web with JavaScript','JavaScript'),(3,'Systems in C++','C++');
INSERT INTO enrollments VALUES (1,1,92),(1,2,85),(2,1,70),(3,1,88),(3,3,95),(4,2,60),(5,3,78),(5,1,81);
""",
    "shop": """
CREATE TABLE products(id INTEGER PRIMARY KEY, name TEXT, category TEXT, price REAL, stock INTEGER);
CREATE TABLE orders(id INTEGER PRIMARY KEY, product_id INTEGER, quantity INTEGER, ordered_on TEXT);
INSERT INTO products VALUES (1,'Keyboard','Hardware',45.0,30),(2,'Mouse','Hardware',20.0,50),(3,'Monitor','Hardware',180.0,12),(4,'IDE License','Software',99.0,999),(5,'Cloud Credits','Software',25.0,999);
INSERT INTO orders VALUES (1,1,2,'2026-11-01'),(2,3,1,'2026-11-03'),(3,4,5,'2026-11-05'),(4,2,10,'2026-11-07'),(5,1,1,'2026-11-09');
""",
    "empty": "",
}
ALLOWED_PRAGMAS = {"table_info", "table_list", "index_list", "foreign_key_list", "table_xinfo"}
MAX_ROWS, MAX_RESULTS, TIME_LIMIT = 200, 5, 3.0


def run(dataset, setup, query):
    conn = sqlite3.connect(":memory:")
    conn.execute("PRAGMA max_page_count=400")
    started = time.time()
    out = {"results": [], "error": None, "tables": []}
    try:
        conn.executescript(DATASETS.get(dataset, ""))
        conn.set_authorizer(_auth)
        conn.set_progress_handler(lambda: 1 if time.time() - started > TIME_LIMIT else 0, 2000)
        for stmt_group in (setup, query):
            for stmt in split_statements(stmt_group or ""):
                _exec(conn, stmt, out, collect=(stmt_group is query))
        conn.commit()
        conn.set_authorizer(None)
        for (name,) in conn.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"):
            out["tables"].append({"name": name, "columns": [{"name": r[1], "type": r[2]} for r in conn.execute(f'PRAGMA table_info("{name}")')]})
    except sqlite3.Error as e:
        out["error"] = str(e)
    finally:
        conn.close()
    out["time_ms"] = int((time.time() - started) * 1000)
    return out


def split_statements(sql):
    stmts, buf = [], ""
    for ch in sql:
        buf += ch
        if ch == ";" and sqlite3.complete_statement(buf):
            stmts.append(buf.strip())
            buf = ""
    if buf.strip():
        stmts.append(buf.strip())
    return stmts


def _exec(conn, sql, out, collect):
    cur = conn.execute(sql)
    if cur.description and collect and len(out["results"]) < MAX_RESULTS:
        rows = cur.fetchmany(MAX_ROWS + 1)
        out["results"].append({"sql": sql[:200], "columns": [d[0] for d in cur.description], "rows": [list(r) for r in rows[:MAX_ROWS]], "truncated": len(rows) > MAX_ROWS})
    elif collect:
        out["results"].append({"sql": sql[:200], "columns": [], "rows": [], "rowcount": cur.rowcount, "truncated": False})


def _auth(action, a1, a2, db, source):
    if action in (sqlite3.SQLITE_ATTACH, sqlite3.SQLITE_DETACH):
        return sqlite3.SQLITE_DENY
    if action == sqlite3.SQLITE_PRAGMA and (a1 or "").lower() not in ALLOWED_PRAGMAS:
        return sqlite3.SQLITE_DENY
    if action == sqlite3.SQLITE_FUNCTION and (a2 or "").lower() in ("load_extension", "readfile", "writefile"):
        return sqlite3.SQLITE_DENY
    return sqlite3.SQLITE_OK
