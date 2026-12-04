-- ====================================================================
-- Restore the default subscription plans lost at the platform cutover
--
-- Same cutover data loss as 20261204140000 (role_permissions): the
-- 20260831 squash seeded Free/Pro/Enterprise into the legacy `private`
-- schema; the cutover recreated donate_private.subscription_plans
-- schema-only and the tiers never crossed over.
--
-- Consequence: attach_default_plan() looks up the plan by name 'Free'
-- and returns NEW untouched when it is missing, so every org created
-- since the cutover has NO subscription row at all.
--
-- Restores the three tiers with the CURRENT feature contract (seed.sql:
-- core capabilities in every tier; differentiation moves to usage
-- limits later) and the squash's pricing. subscription_plans.name has
-- no unique constraint, so idempotency uses WHERE NOT EXISTS.
-- Backfills the missing Free subscription for existing plan-less orgs
-- with the same shape the trigger writes.
-- ====================================================================

SET search_path = donate, donate_private, shared, extensions;

INSERT INTO donate_private.subscription_plans
  (name, description, price_monthly, price_yearly, features, is_active)
SELECT v.name, v.description, v.price_monthly, v.price_yearly,
       v.features::jsonb, true
FROM (VALUES
  ('Free',
   'Basic features for small teams',
   0, 0,
   '["members","invites","campaigns","settings"]'),
  ('Pro',
   'Advanced features for growing teams',
   29, 290,
   '["members","invites","campaigns","settings"]'),
  ('Enterprise',
   'Full features for large organizations',
   99, 990,
   '["members","invites","campaigns","settings"]')
) AS v(name, description, price_monthly, price_yearly, features)
WHERE NOT EXISTS (
  SELECT 1 FROM donate_private.subscription_plans sp WHERE sp.name = v.name
);

-- Backfill orgs created while the Free plan was missing: same insert
-- shape as trg_attach_default_plan (active, one-month period).
INSERT INTO donate_private.organization_subscriptions
  (organization_id, plan_id, status, current_period_start, current_period_end)
SELECT o.id, p.id, 'active', NOW(), NOW() + interval '1 month'
FROM donate_private.organizations o
CROSS JOIN donate_private.subscription_plans p
WHERE p.name = 'Free'
  AND NOT EXISTS (
    SELECT 1 FROM donate_private.organization_subscriptions os
    WHERE os.organization_id = o.id
  );
