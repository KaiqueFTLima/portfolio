// Supabase project used for accounts and cloud saves (see supabase/schema.sql).
// The anon / publishable key is public by design: row-level security protects each city.
// Never put the service_role / secret key here. Empty values hide the account feature.
window.POMOCITY_CLOUD = { url: '', key: '' };
