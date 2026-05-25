# Cabinet Aurélie Moreau — Site Nutritionniste

## Problem Statement (original, FR)
"créer un site web qui permet de prendre des rendez-vous et de donner des conseils en tant que nutritionniste"

## Architecture
- Backend: FastAPI + MongoDB + Resend + JWT (bcrypt) + asyncio
- Frontend: React 19 + Tailwind + shadcn/ui + React Router 7 + sonner
- Fonts: Cormorant Garamond + Outfit | Palette: terracotta/sage/forest on cream

## Iterations Completed

### Iteration 1 (Feb 2026) — MVP Public
- 6 pages FR : Accueil, À propos, Conseils (liste + détail), Contact, Réservation
- Booking flow + Resend email confirmation
- 4 blog articles seedés
- Backend 13/13 tests, frontend E2E vert

### Iteration 2 (Feb 2026) — Admin features (P1)
- **JWT Auth** : /api/admin/setup (one-shot) + /api/auth/login + /api/auth/me
- **Dashboard admin** (/admin) avec 4 onglets :
  - Rendez-vous (filtres + confirmer/terminer/annuler/supprimer)
  - Témoignages (CRUD + publier/dépublier)
  - Horaires & jours fériés (jours ouverts, créneaux personnalisables, dates fermées)
  - Newsletter (liste + export CSV)
- **Carrousel témoignages** sur l'accueil (5 témoignages seedés)
- **Formulaire newsletter** dans le footer
- L'API /api/booking/availability respecte automatiquement la config admin

## Test Status (Iteration 2)
- Backend: 34/35 (1 échec stale-data, non régression)
- Frontend: 16/16 (100%)

## Backlog
- P2: Resend Audiences sync (en attente d'Audience ID utilisateur)
- P2: Stripe paiement consultation
- P2: Réinitialisation mot de passe admin
- P2: Notifications email pour Aurélie à chaque nouveau RDV
- P3: Multi-langue (EN)
- P3: Calendar export ICS pour les patients
