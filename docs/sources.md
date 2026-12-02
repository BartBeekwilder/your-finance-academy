# Where new accounts come from (since 1 Dec 2026)

Every new account remembers how it found us (lib/finance/source.ts; the
homepage does the same in public/home/index.html). Use a link code in every
promotion, for example:

- https://www.yourfinanceacademy.com/?ref=tiktok
- https://www.yourfinanceacademy.com/?ref=instagram&utm_campaign=december
- https://www.yourfinanceacademy.com/?ref=vriend-jan
- utm links work too: ?utm_source=newsletter&utm_campaign=launch

Without a code the referring site counts (e.g. reddit.com), else "direct".
The first visit with a code is kept on that device for 90 days; a later
visit with a NEW code replaces it (the last campaign before sign-up wins).
Sign-ups in the iOS app itself carry no code (Apple's App Analytics has
campaign links for that: apps.apple.com/app/id6832963643?pt=…&ct=tiktok).

## Sign-ups per source (Supabase › SQL editor)

```sql
select coalesce(raw_user_meta_data->'source'->>'ref', '(unknown)') as source,
       raw_user_meta_data->'source'->>'campaign' as campaign,
       count(*) as accounts,
       min(created_at)::date as first, max(created_at)::date as latest
from auth.users
where created_at > '2026-12-01'
group by 1, 2
order by accounts desc;
```

## Paying customers per source

New Stripe subscriptions carry `source` in their metadata (e.g.
`tiktok/december`). Stripe › Subscriptions › filter or export with the
metadata column. App Store subscribers: RevenueCat / App Store Connect.

## App Store switches (on approval day)

- Homepage: `PF_APP_STORE.live = true` at the top of public/home/index.html
  (Smart App Banner on iPhone + App Store badges in the hero, the phone
  section and the closing call to action).
- Web app: Vercel env `NEXT_PUBLIC_PF_APP_STORE=on` (Smart App Banner on
  /app), then redeploy.
