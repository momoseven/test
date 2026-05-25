from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import asyncio
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, date

import resend


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Resend
RESEND_API_KEY = os.environ.get("RESEND_API_KEY", "")
SENDER_EMAIL = os.environ.get("SENDER_EMAIL", "onboarding@resend.dev")
NUTRITIONIST_EMAIL = os.environ.get("NUTRITIONIST_EMAIL", "onboarding@resend.dev")
if RESEND_API_KEY:
    resend.api_key = RESEND_API_KEY

app = FastAPI(title="Cabinet Aurélie Moreau — Nutrition")
api_router = APIRouter(prefix="/api")


# ---------- Models ----------
SERVICES = {
    "premiere": {"label": "Première consultation", "duration": "60 min", "price": "75 €"},
    "suivi": {"label": "Consultation de suivi", "duration": "30 min", "price": "45 €"},
    "bilan": {"label": "Bilan nutritionnel complet", "duration": "90 min", "price": "110 €"},
    "sport": {"label": "Nutrition sportive", "duration": "60 min", "price": "85 €"},
}

TIME_SLOTS = ["09:00", "10:00", "11:00", "14:00", "15:00", "16:00", "17:00"]


class AppointmentCreate(BaseModel):
    full_name: str
    email: EmailStr
    phone: str
    service: str
    appointment_date: str  # ISO date YYYY-MM-DD
    time_slot: str
    message: Optional[str] = ""


class Appointment(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    full_name: str
    email: str
    phone: str
    service: str
    service_label: str
    appointment_date: str
    time_slot: str
    message: Optional[str] = ""
    status: str = "pending"
    email_sent: bool = False
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class Article(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    slug: str
    title: str
    excerpt: str
    content: str
    cover: str
    category: str
    read_time: str
    published_at: str


# ---------- Seed articles ----------
SEED_ARTICLES: List[dict] = [
    {
        "id": str(uuid.uuid4()),
        "slug": "manger-saison-bienfaits",
        "title": "Manger de saison : un acte de santé et de gourmandise",
        "excerpt": "Pourquoi privilégier les fruits et légumes de saison transforme durablement votre vitalité et votre rapport au goût.",
        "content": "Adopter une alimentation de saison, c'est offrir à son corps des aliments cueillis à maturité, riches en nutriments et en saveurs. Les tomates de juillet n'ont rien à voir avec celles d'hiver : leurs caroténoïdes sont plus abondants, leur goût plus dense, leur empreinte écologique plus douce.\n\nManger de saison permet aussi de varier naturellement les apports : courges et choux en hiver pour leur fibres et leurs antioxydants, fraises et asperges au printemps pour leur fraîcheur diurétique, melons et tomates en été pour leur hydratation, châtaignes et coings à l'automne pour leur réconfort.\n\nMon conseil : faites un tour au marché chaque semaine, demandez au producteur ce qui est arrivé à maturité, et laissez-vous guider. Votre assiette deviendra un calendrier vivant.",
        "cover": "https://images.unsplash.com/photo-1540420773420-3366772f4999?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1NTJ8MHwxfHNlYXJjaHwzfHxmcmVzaCUyMGhlYWx0aHklMjBmb29kJTIwdmlicmFudCUyMGluZ3JlZGllbnRzfGVufDB8fHx8MTc3OTY2NzQ3NXww&ixlib=rb-4.1.0&q=85",
        "category": "Alimentation",
        "read_time": "5 min",
        "published_at": "2026-01-12",
    },
    {
        "id": str(uuid.uuid4()),
        "slug": "petit-dejeuner-equilibre",
        "title": "Le petit-déjeuner idéal n'existe pas (et c'est tant mieux)",
        "excerpt": "Tartine beurrée, bol de flocons, œufs brouillés ou simple café : décryptage des matins qui vous correspondent vraiment.",
        "content": "Il n'y a pas un seul bon petit-déjeuner, il y a le vôtre. Certaines personnes ont besoin d'un apport solide au lever pour tenir jusqu'au déjeuner ; d'autres préfèrent un démarrage léger et un repas consistant à 11h. Écouter sa faim matinale est la première règle.\n\nQuelques principes utiles : associer une source de protéines (œuf, fromage frais, yaourt, oléagineux) à une source de glucides complexes (pain au levain, flocons d'avoine, fruits entiers) pour stabiliser la glycémie. Limiter le sucre rapide isolé qui provoque un pic puis une chute d'énergie en milieu de matinée.\n\nEt surtout, déconstruire les injonctions : le petit-déjeuner sucré « à la française » n'est pas une obligation. Une assiette salée peut convenir merveilleusement bien, à condition qu'elle vous mette en joie.",
        "cover": "https://images.pexels.com/photos/34618707/pexels-photo-34618707.jpeg",
        "category": "Habitudes",
        "read_time": "6 min",
        "published_at": "2026-01-28",
    },
    {
        "id": str(uuid.uuid4()),
        "slug": "intuitive-eating",
        "title": "Alimentation intuitive : retrouver la liberté à table",
        "excerpt": "Et si vous arrêtiez de compter les calories pour réapprendre à écouter votre faim, votre satiété, et vos envies ?",
        "content": "L'alimentation intuitive est une approche développée par deux nutritionnistes américaines dans les années 90. Elle propose d'abandonner les régimes pour reconnecter avec les signaux internes du corps : la faim, la satiété, le plaisir.\n\nDix principes structurent cette approche, parmi lesquels : rejeter la mentalité des régimes, honorer sa faim, faire la paix avec les aliments, respecter sa satiété, découvrir la satisfaction, et bouger pour le plaisir et non pour brûler.\n\nDans ma pratique, j'observe que les patientes et patients qui adoptent cette posture retrouvent un rapport apaisé à la nourriture en quelques mois. Cela demande du temps, du soutien, et parfois un accompagnement spécifique, surtout lorsque l'histoire alimentaire est complexe.",
        "cover": "https://images.unsplash.com/photo-1620706857370-e1b9770e8bb1?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1NTJ8MHwxfHNlYXJjaHwyfHxmcmVzaCUyMGhlYWx0aHklMjBmb29kJTIwdmlicmFudCUyMGluZ3JlZGllbnRzfGVufDB8fHx8MTc3OTY2NzQ3NXww&ixlib=rb-4.1.0&q=85",
        "category": "Bien-être",
        "read_time": "7 min",
        "published_at": "2026-02-04",
    },
    {
        "id": str(uuid.uuid4()),
        "slug": "hydratation-au-quotidien",
        "title": "Hydratation : au-delà des 1,5 litres par jour",
        "excerpt": "Boire est essentiel, mais la règle universelle n'existe pas. Comment ajuster vos apports à votre vie réelle.",
        "content": "L'eau représente environ 60 % de notre poids corporel. Une déshydratation même légère altère la concentration, l'humeur, et la performance physique. Mais combien faut-il boire ?\n\nLes recommandations officielles oscillent entre 1,5 et 2 litres pour un adulte sédentaire en climat tempéré. Cette quantité inclut l'eau contenue dans les aliments (fruits, légumes, soupes représentent 20 à 30 % des apports).\n\nÉcoutez votre soif, observez la couleur de vos urines (jaune clair = bien hydraté), et adaptez selon l'activité physique, la chaleur, la grossesse ou l'allaitement. Privilégiez l'eau plate, les tisanes, l'eau aromatisée maison (concombre, menthe, citron) plutôt que les sodas et jus industriels.",
        "cover": "https://images.pexels.com/photos/5337519/pexels-photo-5337519.jpeg",
        "category": "Nutrition",
        "read_time": "4 min",
        "published_at": "2026-02-10",
    },
]


async def seed_articles():
    count = await db.articles.count_documents({})
    if count == 0:
        await db.articles.insert_many([dict(a) for a in SEED_ARTICLES])
        logging.info(f"Seeded {len(SEED_ARTICLES)} articles")


# ---------- Email ----------
def build_confirmation_email(appointment: Appointment) -> str:
    service_info = SERVICES.get(appointment.service, {})
    return f"""
    <!doctype html>
    <html>
      <body style="margin:0;padding:0;background:#FDFDF9;font-family:Arial,sans-serif;color:#2B332C;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FDFDF9;padding:40px 0;">
          <tr><td align="center">
            <table role="presentation" width="560" cellpadding="0" cellspacing="0"
              style="background:#FFFFFF;border:1px solid #E8E8E0;border-radius:18px;overflow:hidden;">
              <tr>
                <td style="background:#C66545;padding:32px 40px;color:#FFFFFF;">
                  <p style="margin:0;font-size:13px;letter-spacing:2px;text-transform:uppercase;opacity:0.85;">Cabinet Aurélie Moreau</p>
                  <h1 style="margin:8px 0 0;font-family:Georgia,serif;font-weight:400;font-size:28px;">Votre rendez-vous est confirmé</h1>
                </td>
              </tr>
              <tr>
                <td style="padding:32px 40px;">
                  <p style="margin:0 0 16px;font-size:16px;">Bonjour {appointment.full_name},</p>
                  <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#5C665D;">
                    Je vous remercie pour votre confiance. Votre rendez-vous a bien été enregistré. Voici les détails&nbsp;:
                  </p>
                  <table cellpadding="0" cellspacing="0" width="100%"
                    style="background:#F5F5ED;border-radius:14px;padding:20px;">
                    <tr><td style="padding:6px 12px;color:#5C665D;font-size:13px;">Prestation</td>
                        <td style="padding:6px 12px;font-size:15px;"><strong>{appointment.service_label}</strong></td></tr>
                    <tr><td style="padding:6px 12px;color:#5C665D;font-size:13px;">Date</td>
                        <td style="padding:6px 12px;font-size:15px;"><strong>{appointment.appointment_date}</strong></td></tr>
                    <tr><td style="padding:6px 12px;color:#5C665D;font-size:13px;">Heure</td>
                        <td style="padding:6px 12px;font-size:15px;"><strong>{appointment.time_slot}</strong></td></tr>
                    <tr><td style="padding:6px 12px;color:#5C665D;font-size:13px;">Durée</td>
                        <td style="padding:6px 12px;font-size:15px;">{service_info.get('duration','—')}</td></tr>
                  </table>
                  <p style="margin:24px 0 0;font-size:14px;line-height:1.6;color:#5C665D;">
                    Si vous devez décaler ou annuler, merci de me prévenir au moins 24h à l'avance.
                    À très vite,<br/><em>Aurélie Moreau, diététicienne-nutritionniste</em>
                  </p>
                </td>
              </tr>
              <tr>
                <td style="background:#F5F5ED;padding:18px 40px;color:#7C8B74;font-size:12px;">
                  12 rue des Tilleuls, 75011 Paris &nbsp;·&nbsp; contact@aurelienutrition.fr
                </td>
              </tr>
            </table>
          </td></tr>
        </table>
      </body>
    </html>
    """


async def send_confirmation_email(appointment: Appointment) -> bool:
    if not RESEND_API_KEY:
        logging.warning("RESEND_API_KEY not set — skipping email")
        return False
    params = {
        "from": f"Aurélie Moreau <{SENDER_EMAIL}>",
        "to": [appointment.email],
        "subject": f"Confirmation de votre rendez-vous · {appointment.appointment_date} à {appointment.time_slot}",
        "html": build_confirmation_email(appointment),
    }
    try:
        email = await asyncio.to_thread(resend.Emails.send, params)
        logging.info(f"Email sent: {email}")
        return True
    except Exception as e:
        logging.error(f"Email send failed: {e}")
        return False


# ---------- Routes ----------
@api_router.get("/")
async def root():
    return {"message": "Cabinet Aurélie Moreau — API"}


@api_router.get("/services")
async def get_services():
    return [{"key": k, **v} for k, v in SERVICES.items()]


@api_router.get("/articles", response_model=List[Article])
async def list_articles():
    docs = await db.articles.find({}, {"_id": 0}).sort("published_at", -1).to_list(100)
    return docs


@api_router.get("/articles/{slug}", response_model=Article)
async def get_article(slug: str):
    doc = await db.articles.find_one({"slug": slug}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Article introuvable")
    return doc


@api_router.get("/booking/availability")
async def get_availability(date_iso: str):
    """Return available time slots for a given date (YYYY-MM-DD)."""
    try:
        d = datetime.strptime(date_iso, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=400, detail="Format de date invalide")

    # Weekends (Sat=5, Sun=6) closed
    if d.weekday() >= 5:
        return {"date": date_iso, "available": [], "closed": True}

    booked_docs = await db.appointments.find(
        {"appointment_date": date_iso, "status": {"$ne": "cancelled"}},
        {"_id": 0, "time_slot": 1},
    ).to_list(100)
    booked = {b["time_slot"] for b in booked_docs}
    available = [s for s in TIME_SLOTS if s not in booked]
    return {"date": date_iso, "available": available, "booked": list(booked), "closed": False}


@api_router.post("/appointments", response_model=Appointment)
async def create_appointment(payload: AppointmentCreate):
    if payload.service not in SERVICES:
        raise HTTPException(status_code=400, detail="Prestation invalide")
    if payload.time_slot not in TIME_SLOTS:
        raise HTTPException(status_code=400, detail="Créneau invalide")
    try:
        d = datetime.strptime(payload.appointment_date, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=400, detail="Date invalide")
    if d < date.today():
        raise HTTPException(status_code=400, detail="La date doit être future")
    if d.weekday() >= 5:
        raise HTTPException(status_code=400, detail="Le cabinet est fermé le week-end")

    existing = await db.appointments.find_one({
        "appointment_date": payload.appointment_date,
        "time_slot": payload.time_slot,
        "status": {"$ne": "cancelled"},
    })
    if existing:
        raise HTTPException(status_code=409, detail="Ce créneau vient d'être réservé")

    appt = Appointment(
        full_name=payload.full_name.strip(),
        email=payload.email,
        phone=payload.phone.strip(),
        service=payload.service,
        service_label=SERVICES[payload.service]["label"],
        appointment_date=payload.appointment_date,
        time_slot=payload.time_slot,
        message=(payload.message or "").strip(),
        status="confirmed",
    )
    # send email then persist with email_sent flag
    sent = await send_confirmation_email(appt)
    appt.email_sent = sent
    await db.appointments.insert_one(appt.model_dump())
    return appt


@api_router.get("/appointments", response_model=List[Appointment])
async def list_appointments():
    docs = await db.appointments.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return docs


# Contact form
class ContactMessage(BaseModel):
    name: str
    email: EmailStr
    message: str


@api_router.post("/contact")
async def post_contact(payload: ContactMessage):
    doc = {
        "id": str(uuid.uuid4()),
        "name": payload.name.strip(),
        "email": payload.email,
        "message": payload.message.strip(),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.contact_messages.insert_one(doc)
    return {"status": "ok"}


# Mount
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@app.on_event("startup")
async def on_startup():
    await seed_articles()


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
