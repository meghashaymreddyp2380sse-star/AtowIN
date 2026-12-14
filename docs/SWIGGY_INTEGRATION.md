# Swiggy Builders Club application preparation

## Applicant

AtowIN is an India-focused roadside assistance product serving customers who need towing or fuel support. The optional food/grocery surface is intended as an additional ordering path during roadside delays or recovery.

## Use case

Customers may browse Swiggy Food restaurants or Instamart products in AtowIN, link their Swiggy account using the documented authorization flow, see Swiggy-provided availability/pricing/ETA as returned, place orders fulfilled by Swiggy, and track them through Swiggy. AtowIN providers are never assigned these deliveries.

## Architecture overview

The web and Expo clients call an AtowIN server-side gateway. A `FoodCommerceProvider` interface isolates an implementation backed currently by fixtures/mock data; only after approval and official docs/credentials will a real adapter be written. Tokens and linked-user credentials remain encrypted server-side. CI uses mocks and never places a live order.

## Required application details to complete

- Redirect URI(s): pending final Pages and Vercel deployment URLs.
- Static outbound IP/gateway: pending owner decision. Supabase Edge Functions and Vercel do not provide fixed outbound IPs; a small fixed-IP gateway has been proposed but not built.
- Security contact: owner to provide.
- Approval, pricing/terms, official auth/tool schemas: pending Swiggy response.

## UI/code safeguards

`ENABLE_SWIGGY` defaults off. Keep Swiggy attribution visible on every Swiggy surface, display returned price/availability/time faithfully, store minimal transaction data, and do not scrape or benchmark. Dineout excluded.

## Status

Application content prepared; no credentials or official integration docs available. Mock only. No claims of Swiggy availability on the landing page.
