DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'polis'
      AND column_name = 'description'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'polis'
      AND column_name = 'desc'
  ) THEN
    ALTER TABLE polis RENAME COLUMN description TO "desc";
  END IF;
END $$;

ALTER TABLE medicines ADD COLUMN IF NOT EXISTS "desc" TEXT;

UPDATE medicines
SET type = 'biasa'
WHERE type NOT IN ('biasa', 'keras');

ALTER TABLE medicines DROP CONSTRAINT IF EXISTS medicines_type_check;
ALTER TABLE medicines
  ADD CONSTRAINT medicines_type_check CHECK (type IN ('biasa', 'keras'));

CREATE UNIQUE INDEX IF NOT EXISTS uq_appointments_active_slot
  ON appointments(doctor_id, sch_id, booking_date)
  WHERE status NOT IN ('rejected', 'cancelled');

CREATE UNIQUE INDEX IF NOT EXISTS uq_schedules_slot
  ON schedules(doctor_id, day, start_time);

-- Versi token sesi: dinaikkan setiap password berubah agar JWT lama
-- otomatis tidak berlaku meskipun cookie-nya masih bertanda tangan sah.
ALTER TABLE users ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 0;
