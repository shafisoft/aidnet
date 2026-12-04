-- ====================================================================
-- Restore the role_permissions matrix lost at the platform cutover
--
-- The 2026-11-04 cutover recreated donate_private.role_permissions as
-- an EMPTY table (schema-only pg_dump import). The seeds that used to
-- populate it — the full matrix in 20240814160000_initial_schema.sql
-- and the campaigns:* + donations:manage additions in the 20260831
-- squash and 20261006 donation_reports — landed in the legacy `private`
-- schema before the rename and never made it across.
--
-- Net effect: can_perform fell back to the is_owner shortcut for every
-- action, so non-owner members (role 'member'/'admin'/'viewer') lost
-- org:read and could not open their org workspace — org selection,
-- campaigns, member and invite management all silently failed.
--
-- This restores the UNION of the three historical seeds, minus the
-- dropped todos:* feature (20261008093154). subscription:* and
-- update:org were never role-seeded historically (owner shortcut only)
-- and stay that way. Idempotent ON CONFLICT DO NOTHING.
-- ====================================================================

SET search_path = donate, donate_private, shared, extensions;

-- The org roles lookup was also recreated empty and gates the
-- role_permissions FK. Restore the three org roles (system admin lives
-- in shared.profiles.is_system_admin, not here).
INSERT INTO donate_private.roles (name, description, is_system_role) VALUES
  ('admin', 'Organization administrator with elevated access', false),
  ('member', 'Organization member with standard access', false),
  ('viewer', 'Organization viewer with read-only access', false)
ON CONFLICT (name) DO NOTHING;

INSERT INTO donate_private.role_permissions (role, permission) VALUES
  -- org lifecycle
  ('admin', 'org:read'), ('admin', 'org:update'), ('admin', 'org:delete'),
  ('member', 'org:read'),
  ('viewer', 'org:read'),
  -- members
  ('admin', 'members:read'), ('admin', 'members:create'),
  ('admin', 'members:update'), ('admin', 'members:delete'),
  ('member', 'members:read'),
  ('viewer', 'members:read'),
  -- invites
  ('admin', 'invites:read'), ('admin', 'invites:create'),
  ('admin', 'invites:delete'),
  ('member', 'invites:read'),
  -- campaigns (20260831 squash)
  ('admin', 'campaigns:read'), ('admin', 'campaigns:create'),
  ('admin', 'campaigns:update'), ('admin', 'campaigns:delete'),
  ('member', 'campaigns:read'), ('member', 'campaigns:create'),
  ('member', 'campaigns:update'), ('member', 'campaigns:delete'),
  ('viewer', 'campaigns:read'),
  -- donation queue review (20261006 donation_reports; owners bypass)
  ('admin', 'donations:manage')
ON CONFLICT (role, permission) DO NOTHING;
