import psycopg2

try:
    conn = psycopg2.connect(
        dbname="postgres",
        user="postgres",
        password="Aditya@71226",
        host="db.vhhclwnugvdcodfvptxc.supabase.co",
        port=5432,
        sslmode="require"
    )
    print("SUCCESS: Connected directly to Supabase PostgreSQL!")
    conn.autocommit = True
    cur = conn.cursor()

    # Tables list
    cur.execute("SELECT tablename FROM pg_tables WHERE schemaname = 'public';")
    tables = [r[0] for r in cur.fetchall()]
    print("Tables in database:", tables)

    # Enable Realtime publications for all dynamic tables
    for tbl in ["train_locations", "predictions", "schedules"]:
        try:
            cur.execute(f"ALTER PUBLICATION supabase_realtime ADD TABLE public.{tbl};")
            print(f"Added {tbl} to supabase_realtime publication")
        except Exception as e:
            print(f"Table {tbl} publication status: {e}")

    # Set policies
    for tbl in ["predictions", "train_locations", "train_states", "trains", "stations", "schedules", "incidents"]:
        try:
            cur.execute(f'DROP POLICY IF EXISTS "Public Full Access" ON public.{tbl};')
            cur.execute(f'CREATE POLICY "Public Full Access" ON public.{tbl} FOR ALL USING (true) WITH CHECK (true);')
            print(f"Granted full public RLS policy for {tbl}")
        except Exception as e:
            print(f"Policy for {tbl}: {e}")

    conn.close()
    print("Supabase database configuration completed successfully!")
except Exception as e:
    print("Connection error:", e)
