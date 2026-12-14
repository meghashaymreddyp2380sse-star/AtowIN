# Design notes

## Direction

Print-inspired editorial roadside service: paper `#F1EDE2`, ink `#111111`, orange `#FF4B1F`, blue `#2D3BFF`, yellow `#FFD400`; serif editorial headlines, sans-serif body, mono operational labels. The emergency request screens are intentionally sparse and high contrast.

## Implemented web landing treatment

- Oversized editorial headline, asymmetric two-column hero, custom CSS tow-truck illustration, concentric road arcs, print-like dot field, numbered steps, compact pricing receipt, sticky mobile CTA.
- Motion is limited to small transform feedback; `prefers-reduced-motion` disables smooth/transition movement.
- No external design references were studied in this environment. Typography uses editorial and system fallback stacks to avoid remote font requests; self-hosted font files remain a design follow-up. The landing supports the OS light/dark preference.

## Mobile adaptation

Expo landing uses vector-like native shapes and typography; no 3D or heavy shader work. This is intentionally lighter for low-end devices. Full mobile screen parity is not yet implemented.
