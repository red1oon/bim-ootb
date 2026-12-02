# ⚠ DO NOT REMOVE - makes the fixture databases of W-SQLITE-EDIT with the SYSTEM SQLite (python3 sqlite3), so the files are written by a SQLite that is not the engine under test. No binary is committed.
# usage: python3 -I sqlite_fixture.py <outfile> <variant>   variants: main | p512av | utf16 | wal | p64k | plain | fts | encrypted
import sys, sqlite3, os, random
out, variant = sys.argv[1], sys.argv[2]
if os.path.exists(out): os.unlink(out)
if variant == 'encrypted':
    random.seed(5); open(out, 'wb').write(bytes(random.getrandbits(8) for _ in range(8192))); sys.exit(0)
c = sqlite3.connect(out); c.isolation_level = None
if variant == 'p512av': c.execute('pragma page_size=512'); c.execute('pragma auto_vacuum=2')
if variant == 'p64k': c.execute('pragma page_size=65536')
if variant == 'utf16': c.execute("pragma encoding='UTF-16le'")
if variant == 'wal': c.execute('pragma journal_mode=wal')
c.execute('begin')
c.execute("create table items(id integer primary key, sku text unique, name text, qty integer, price real, data blob, note text)")
c.execute("create index ix_name on items(name)"); c.execute("create index ix_qty on items(qty)")
random.seed(7)
n = 2500 if variant == 'main' else 400
for i in range(1, n + 1):
    blob = bytes(random.getrandbits(8) for _ in range(24 if i % 50 else 9000)) if variant != 'p64k' else bytes(24)
    c.execute("insert into items values(?,?,?,?,?,?,?)", (i, 'SKU%06d' % i, 'item %d name' % i, i * 3, i * 1.25, blob, None if i % 7 == 0 else 'note %d' % i))
c.execute("create table nopk(a, b)")
for i in range(300): c.execute("insert into nopk values(?,?)", (i, 'v%d' % i))
c.execute("create table kv(k text primary key, v) without rowid")
c.execute("create table kv2(a integer, b text, v, primary key(a,b)) without rowid")
c.execute("create index ix_kv2v on kv2(v)")
for i in range(300): c.execute("insert into kv values(?,?)", ('key%04d' % i, i)); c.execute("insert into kv2 values(?,?,?)", (i, 'b%d' % (i % 5), 'v%d' % i))
if variant in ('main', 'p512av', 'utf16', 'wal', 'fts'):
    c.execute("create table log(id integer primary key autoincrement, msg text)")
    c.execute("create trigger items_au after update on items begin insert into log(msg) values('upd ' || new.id); end")
    c.execute("create table parent(id integer primary key, name text)"); c.execute("create table child(id integer primary key, pid integer references parent(id) on delete cascade, t text)")
    c.execute("create table parent2(id integer primary key, name text)"); c.execute("create table child2(id integer primary key, pid integer references parent2(id), t text)")
    for i in range(1, 21): c.execute("insert into parent values(?,?)", (i, 'p%d' % i)); c.execute("insert into parent2 values(?,?)", (i, 'q%d' % i))
    for i in range(1, 61): c.execute("insert into child values(?,?,?)", (i, (i % 20) + 1, 'c%d' % i)); c.execute("insert into child2 values(?,?,?)", (i, (i % 20) + 1, 'd%d' % i))
    c.execute("create table gen(a integer, b integer generated always as (a*2) virtual, c integer generated always as (a+1) stored)")
    for i in range(50): c.execute("insert into gen(a) values(?)", (i,))
    c.execute("create view v_items as select id, name from items")
    c.execute("create table notnull_t(id integer primary key, x text not null check(length(x) < 20))"); c.execute("insert into notnull_t values(1,'a'),(2,'b')")
if variant == 'fts':
    c.execute("create virtual table docs using fts5(body)"); c.execute("insert into docs(body) values('hello world'),('second doc')")
if variant == 'main':
    c.execute("create table strict_t(id integer primary key, x text) strict"); c.execute("insert into strict_t values(1,'s1'),(2,'s2')")
    try:
        c.execute("create virtual table docs using fts5(body)"); c.execute("insert into docs(body) values('hello world'),('second doc')")
    except Exception as e: sys.stderr.write('no fts5: %s\n' % e)
    c.execute("create table texty(id integer primary key, s text, f real, i integer, b blob, z)")
    c.execute("insert into texty values(1,'café 中文',2.5,42,x'00ff10',NULL),(2,'',0.0,-7,x'',3),(3,'plain',1e300,9007199254740993,x'aa',x'bb')")
    c.execute("pragma user_version=7"); c.execute("pragma application_id=1112624433")
c.execute('commit')
if variant == 'main':
    c.execute("delete from items where id % 11 = 0"); c.execute("delete from nopk where a > 250")    # leaves free space / free pages
if variant == 'wal': c.execute('pragma wal_checkpoint(truncate)')
c.close()
for ext in ('-wal', '-shm', '-journal'):
    if os.path.exists(out + ext): os.unlink(out + ext)
