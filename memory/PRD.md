# Cabinet Aurélie Moreau — Site Nutritionniste

## Problem Statement (original, FR)
"créer un site web qui permet de prendre des rendez-vous et de donner des conseils en tant que nutritionniste"

## User Choices
- Prise de rendez-vous en ligne + Conseils nutritionnels (blog)
- Pas d'authentification
- Pas de chatbot IA
- Notifications email (Resend)
- Design: moderne, minimaliste, chaleureux

## Architecture
- Backend: FastAPI + MongoDB + Resend (async via asyncio.to_thread)
- Frontend: React 19 + Tailwind + shadcn/ui + React Router 7 + sonner
- Fonts: Cormorant Garamond (serif headings) + Outfit (body)
- Palette: terracotta #C66545, sage #7C8B74, forest #2B332C on cream #FDFDF9

## Implemented (Feb 2026)
- 6 pages: Accueil, À propos, Conseils (liste + détail), Contact, Réservation
- Booking flow with shadcn Calendar (FR locale), time slot grid, form validation, Resend email confirmation
- 4 seeded blog articles (manger de saison, petit-déj, alimentation intuitive, hydratation)
- Contact form persisted to MongoDB
- Endpoints: /api/services, /api/articles, /api/articles/{slug}, /api/booking/availability, /api/appointments, /api/contact
- Weekend + past date disabled; double-booking prevented (409); graceful Resend fallback
- All interactive elements carry data-testid attributes

## Test Status
- Backend: 13/13 pytest cases passing
- Frontend: E2E booking, navigation, articles, home all green

## Backlog (P1/P2)
- P1: Admin dashboard to view & manage appointments (mark done, cancel, calendar view)
- P1: Wider time-slot configuration + custom holidays
- P2: Newsletter signup
- P2: Online payment for first consultation (Stripe)
- P2: Patient testimonials section
- P2: Multi-language support (EN)
