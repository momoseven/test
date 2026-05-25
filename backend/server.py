from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request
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
from datetime import datetime, timezone, date, timedelta

import bcrypt
import jwt
import resend

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Resend
RESEND_API_KEY = os.environ.get("RESEND_API_KEY", "")
SENDER_EMAIL = os.environ.get("SENDER_EMAIL", "onboarding@resend.dev")
if RESEND_API_KEY:
    resend.api_key = RESEND_API_KEY

# JWT
JWT_SECRET = os.environ.get("JWT_SECRET", "change-me")
JWT_ALGORITHM = "HS256"
JWT_EXPIRY_DAYS = 7

app = FastAPI(title="Cabinet Aurélie Moreau — Nutrition")
api_router = APIRouter(prefix="/api")


# ------------------- Domain constants -------------------
SERVICES = {
    "premiere": {"label": "Première consultation", "duration": "60 min", "price": "75 €"},
    "suivi": {"label": "Consultation de suivi", "duration": "30 min", "price": "45 €"},
    "bilan": {"label": "Bilan nutritionnel complet", "duration": "90 min", "price": "110 €"},
    "sport": {"label": "Nutrition sportive", "duration": "60 min", "price": "85 €"},
}

DEFAULT_SETTINGS = {
    "id": "schedule",
    # 0=Mon ... 6=Sun
    "open_days": [0, 1, 2, 3, 4],
    "time_slots": ["09:00", "10:00", "11:00", "14:00", "15:00", "16:00", "17:00"],
    "holidays": [],  # list of ISO date strings YYYY-MM-DD
}


# ------------------- Models -------------------
class AppointmentCreate(BaseModel):
    full_name: str
    email: EmailStr
    phone: str
    service: str
    appointment_date: str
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
    status: str = "confirmed"  # confirmed | cancelled | done
    email_sent: bool = False
    reminder_sent: bool = False
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class AppointmentUpdate(BaseModel):
    status: str  # confirmed | cancelled | done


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


class Testimonial(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    author: str
    role: Optional[str] = ""
    content: str
    rating: int = 5
    published: bool = True
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class TestimonialInput(BaseModel):
    author: str
    role: Optional[str] = ""
    content: str
    rating: int = 5
    published: bool = True


class ScheduleSettings(BaseModel):
    open_days: List[int]
    time_slots: List[str]
    holidays: List[str]


class ContactMessage(BaseModel):
    name: str
    email: EmailStr
    message: str


class NewsletterSubscribe(BaseModel):
    email: EmailStr


# ---------- Auth models ----------
class AdminSetupInput(BaseModel):
    email: EmailStr
    password: str
    name: Optional[str] = "Admin"


class LoginInput(BaseModel):
    email: EmailStr
    password: str


class ChangePasswordInput(BaseModel):
    current_password: str
    new_password: str


class ForgotPasswordInput(BaseModel):
    email: EmailStr


class ResetPasswordInput(BaseModel):
    token: str
    new_password: str


class AdminPublic(BaseModel):
    id: str
    email: EmailStr
    name: str
    role: str = "admin"


# ------------------- Helpers -------------------
def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()


def verify_password(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode(), hashed.encode())
    except Exception:
        return False


def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(days=JWT_EXPIRY_DAYS),
        "type": "access",
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


async def get_current_admin(request: Request) -> dict:
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Non authentifié")
    token = auth_header[7:]
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Session expirée")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Token invalide")

    user = await db.admins.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(status_code=401, detail="Compte introuvable")
    return user


async def get_schedule() -> dict:
    doc = await db.settings.find_one({"id": "schedule"}, {"_id": 0})
    if not doc:
        await db.settings.insert_one(DEFAULT_SETTINGS)
        return dict(DEFAULT_SETTINGS)
    return doc


# ------------------- Seed -------------------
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

SEED_TESTIMONIALS: List[dict] = [
    {
        "id": str(uuid.uuid4()),
        "author": "Camille R.",
        "role": "Maman de deux enfants",
        "content": "Après des années de régimes ratés, Aurélie m'a aidée à réconcilier plaisir et équilibre. Je n'ai plus jamais ouvert un livre de calories. Trois kilos perdus en six mois, et surtout une paix retrouvée à table.",
        "rating": 5,
        "published": True,
        "created_at": datetime.now(timezone.utc).isoformat(),
    },
    {
        "id": str(uuid.uuid4()),
        "author": "Mathieu L.",
        "role": "Coureur amateur",
        "content": "J'avais besoin d'ajuster mon alimentation pour préparer un marathon. Plan sur mesure, écoute attentive, conseils concrets. Aurélie est une vraie partenaire de performance.",
        "rating": 5,
        "published": True,
        "created_at": datetime.now(timezone.utc).isoformat(),
    },
    {
        "id": str(uuid.uuid4()),
        "author": "Sophie M.",
        "role": "Patiente depuis 2023",
        "content": "Bienveillance, écoute, expertise. Le cabinet est chaleureux, la consultation toujours adaptée à mon humeur du jour. Je recommande à tous ceux qui veulent enfin avancer sans pression.",
        "rating": 5,
        "published": True,
        "created_at": datetime.now(timezone.utc).isoformat(),
    },
    {
        "id": str(uuid.uuid4()),
        "author": "Yann B.",
        "role": "Cadre, 42 ans",
        "content": "Je suis arrivé sceptique, j'en suis ressorti convaincu. La méthode d'Aurélie est tout sauf un régime : c'est une rééducation alimentaire, douce, intelligente, qui s'inscrit dans le temps long.",
        "rating": 5,
        "published": True,
        "created_at": datetime.now(timezone.utc).isoformat(),
    },
    {
        "id": str(uuid.uuid4()),
        "author": "Élise D.",
        "role": "Étudiante en médecine",
        "content": "Suivi en visio pendant six mois, parfaitement organisé. Aurélie m'a accompagnée à travers ma grossesse avec des conseils précis, rassurants et toujours basés sur la science.",
        "rating": 5,
        "published": True,
        "created_at": datetime.now(timezone.utc).isoformat(),
    },
]


async def seed_data():
    if await db.articles.count_documents({}) == 0:
        await db.articles.insert_many([dict(a) for a in SEED_ARTICLES])
        logging.info("Seeded articles")
    if await db.testimonials.count_documents({}) == 0:
        await db.testimonials.insert_many([dict(t) for t in SEED_TESTIMONIALS])
        logging.info("Seeded testimonials")
    await db.settings.update_one(
        {"id": "schedule"},
        {"$setOnInsert": DEFAULT_SETTINGS},
        upsert=True,
    )
    await db.admins.create_index("email", unique=True)
    await db.password_reset_tokens.create_index("token", unique=True)


# ------------------- Email -------------------
def build_confirmation_email(appointment: Appointment) -> str:
    service_info = SERVICES.get(appointment.service, {})
    return f"""
    <!doctype html>
    <html><body style="margin:0;padding:0;background:#FDFDF9;font-family:Arial,sans-serif;color:#2B332C;">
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
                  Je vous remercie pour votre confiance. Votre rendez-vous a bien été enregistré. Voici les détails :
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
                12 rue des Tilleuls, 75011 Paris · contact@aurelienutrition.fr
              </td>
            </tr>
          </table>
        </td></tr>
      </table>
    </body></html>
    """


async def send_confirmation_email(appointment: Appointment) -> bool:
    if not RESEND_API_KEY:
        return False
    params = {
        "from": f"Aurélie Moreau <{SENDER_EMAIL}>",
        "to": [appointment.email],
        "subject": f"Confirmation de votre rendez-vous · {appointment.appointment_date} à {appointment.time_slot}",
        "html": build_confirmation_email(appointment),
    }
    try:
        await asyncio.to_thread(resend.Emails.send, params)
        return True
    except Exception as e:
        logging.error(f"Email send failed: {e}")
        return False


def build_admin_notification_email(appointment: Appointment) -> str:
    service_info = SERVICES.get(appointment.service, {})
    dashboard_url = f"{os.environ.get('FRONTEND_URL', '')}/admin"
    msg_block = f"<p style=\"margin:14px 0 0;font-size:14px;color:#5C665D;\"><strong>Message :</strong><br/>{appointment.message}</p>" if appointment.message else ""
    return f"""
    <!doctype html>
    <html><body style="margin:0;padding:0;background:#FDFDF9;font-family:Arial,sans-serif;color:#2B332C;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FDFDF9;padding:40px 0;">
        <tr><td align="center">
          <table role="presentation" width="560" cellpadding="0" cellspacing="0"
            style="background:#FFFFFF;border:1px solid #E8E8E0;border-radius:18px;overflow:hidden;">
            <tr>
              <td style="background:#2B332C;padding:28px 36px;color:#FFFFFF;">
                <p style="margin:0;font-size:12px;letter-spacing:2px;text-transform:uppercase;opacity:0.7;">Nouveau rendez-vous</p>
                <h1 style="margin:6px 0 0;font-family:Georgia,serif;font-weight:400;font-size:24px;">{appointment.full_name}</h1>
                <p style="margin:4px 0 0;font-size:14px;color:#E8C8B5;">{appointment.appointment_date} · {appointment.time_slot}</p>
              </td>
            </tr>
            <tr>
              <td style="padding:28px 36px;">
                <table cellpadding="0" cellspacing="0" width="100%" style="background:#F5F5ED;border-radius:12px;padding:16px;">
                  <tr><td style="padding:5px 10px;color:#5C665D;font-size:13px;">Prestation</td>
                      <td style="padding:5px 10px;font-size:14px;"><strong>{appointment.service_label}</strong> ({service_info.get('duration','—')})</td></tr>
                  <tr><td style="padding:5px 10px;color:#5C665D;font-size:13px;">Email</td>
                      <td style="padding:5px 10px;font-size:14px;"><a href="mailto:{appointment.email}" style="color:#C66545;">{appointment.email}</a></td></tr>
                  <tr><td style="padding:5px 10px;color:#5C665D;font-size:13px;">Téléphone</td>
                      <td style="padding:5px 10px;font-size:14px;"><a href="tel:{appointment.phone}" style="color:#C66545;">{appointment.phone}</a></td></tr>
                </table>
                {msg_block}
                <table cellpadding="0" cellspacing="0" style="margin-top:24px;">
                  <tr><td style="border-radius:999px;background:#C66545;">
                    <a href="{dashboard_url}" style="display:inline-block;padding:12px 24px;color:#fff;text-decoration:none;font-size:14px;">Ouvrir le dashboard</a>
                  </td></tr>
                </table>
                <p style="margin:24px 0 0;font-size:12px;color:#7C8B74;">Vous recevez ce mail parce que vous êtes l'administrateur du cabinet.</p>
              </td>
            </tr>
          </table>
        </td></tr>
      </table>
    </body></html>
    """


async def send_admin_notification(appointment: Appointment) -> bool:
    if not RESEND_API_KEY:
        return False
    admin = await db.admins.find_one({}, {"_id": 0, "email": 1})
    if not admin or not admin.get("email"):
        return False
    params = {
        "from": f"Réservations <{SENDER_EMAIL}>",
        "to": [admin["email"]],
        "subject": f"Nouveau RDV · {appointment.full_name} · {appointment.appointment_date} {appointment.time_slot}",
        "html": build_admin_notification_email(appointment),
    }
    try:
        await asyncio.to_thread(resend.Emails.send, params)
        return True
    except Exception as e:
        logging.error(f"Admin notif failed: {e}")
        return False


def build_password_reset_email(reset_url: str) -> str:
    return f"""
    <!doctype html>
    <html><body style="margin:0;padding:0;background:#FDFDF9;font-family:Arial,sans-serif;color:#2B332C;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FDFDF9;padding:40px 0;">
        <tr><td align="center">
          <table role="presentation" width="520" cellpadding="0" cellspacing="0"
            style="background:#FFFFFF;border:1px solid #E8E8E0;border-radius:18px;overflow:hidden;">
            <tr><td style="padding:32px 36px;">
              <p style="margin:0;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#7C8B74;">Cabinet Aurélie Moreau</p>
              <h1 style="margin:8px 0 16px;font-family:Georgia,serif;font-weight:400;font-size:26px;">Réinitialisation du mot de passe</h1>
              <p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:#5C665D;">
                Vous avez demandé à réinitialiser votre mot de passe administrateur. Ce lien est valable 1&nbsp;heure.
              </p>
              <table cellpadding="0" cellspacing="0">
                <tr><td style="border-radius:999px;background:#C66545;">
                  <a href="{reset_url}" style="display:inline-block;padding:13px 28px;color:#fff;text-decoration:none;font-size:14px;">Choisir un nouveau mot de passe</a>
                </td></tr>
              </table>
              <p style="margin:24px 0 0;font-size:12px;color:#7C8B74;line-height:1.6;">
                Si le bouton ne fonctionne pas, copiez-collez ce lien :<br/>
                <span style="word-break:break-all;color:#5C665D;">{reset_url}</span>
              </p>
              <p style="margin:18px 0 0;font-size:12px;color:#7C8B74;">
                Vous n'avez pas demandé ce changement ? Ignorez simplement ce message.
              </p>
            </td></tr>
          </table>
        </td></tr>
      </table>
    </body></html>
    """


async def send_password_reset_email(email: str, reset_url: str) -> bool:
    if not RESEND_API_KEY:
        return False
    params = {
        "from": f"Cabinet Aurélie Moreau <{SENDER_EMAIL}>",
        "to": [email],
        "subject": "Réinitialisation de votre mot de passe administrateur",
        "html": build_password_reset_email(reset_url),
    }
    try:
        await asyncio.to_thread(resend.Emails.send, params)
        return True
    except Exception as e:
        logging.error(f"Reset email failed: {e}")
        return False


def build_reminder_email(appointment: dict) -> str:
    service_info = SERVICES.get(appointment.get("service", ""), {})
    return f"""
    <!doctype html>
    <html><body style="margin:0;padding:0;background:#FDFDF9;font-family:Arial,sans-serif;color:#2B332C;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FDFDF9;padding:40px 0;">
        <tr><td align="center">
          <table role="presentation" width="560" cellpadding="0" cellspacing="0"
            style="background:#FFFFFF;border:1px solid #E8E8E0;border-radius:18px;overflow:hidden;">
            <tr>
              <td style="background:#7C8B74;padding:30px 40px;color:#FFFFFF;">
                <p style="margin:0;font-size:12px;letter-spacing:2px;text-transform:uppercase;opacity:0.85;">Rappel · Cabinet Aurélie Moreau</p>
                <h1 style="margin:6px 0 0;font-family:Georgia,serif;font-weight:400;font-size:26px;">À demain !</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:30px 40px;">
                <p style="margin:0 0 16px;font-size:16px;">Bonjour {appointment.get('full_name','')},</p>
                <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#5C665D;">
                  Un petit rappel amical : votre rendez-vous est prévu <strong>demain</strong>.
                </p>
                <table cellpadding="0" cellspacing="0" width="100%"
                  style="background:#F5F5ED;border-radius:14px;padding:18px;">
                  <tr><td style="padding:5px 10px;color:#5C665D;font-size:13px;">Date</td>
                      <td style="padding:5px 10px;font-size:15px;"><strong>{appointment.get('appointment_date','')}</strong></td></tr>
                  <tr><td style="padding:5px 10px;color:#5C665D;font-size:13px;">Heure</td>
                      <td style="padding:5px 10px;font-size:15px;"><strong>{appointment.get('time_slot','')}</strong></td></tr>
                  <tr><td style="padding:5px 10px;color:#5C665D;font-size:13px;">Prestation</td>
                      <td style="padding:5px 10px;font-size:15px;">{appointment.get('service_label','')} ({service_info.get('duration','—')})</td></tr>
                  <tr><td style="padding:5px 10px;color:#5C665D;font-size:13px;">Adresse</td>
                      <td style="padding:5px 10px;font-size:15px;">12 rue des Tilleuls, 75011 Paris</td></tr>
                </table>
                <p style="margin:22px 0 0;font-size:14px;line-height:1.6;color:#5C665D;">
                  En cas d'imprévu, prévenez-moi dès que possible au <strong>01 23 45 67 89</strong>.
                  À demain,<br/><em>Aurélie Moreau</em>
                </p>
              </td>
            </tr>
            <tr>
              <td style="background:#F5F5ED;padding:16px 40px;color:#7C8B74;font-size:12px;">
                Vous recevez ce rappel automatique car vous avez réservé une consultation au cabinet.
              </td>
            </tr>
          </table>
        </td></tr>
      </table>
    </body></html>
    """


async def send_reminder_email(appointment: dict) -> bool:
    if not RESEND_API_KEY:
        return False
    params = {
        "from": f"Aurélie Moreau <{SENDER_EMAIL}>",
        "to": [appointment["email"]],
        "subject": f"Rappel · votre rendez-vous demain à {appointment['time_slot']}",
        "html": build_reminder_email(appointment),
    }
    try:
        await asyncio.to_thread(resend.Emails.send, params)
        return True
    except Exception as e:
        logging.error(f"Reminder email failed: {e}")
        return False


async def process_reminders() -> dict:
    """Find confirmed appointments scheduled for tomorrow and send reminders."""
    tomorrow = (date.today() + timedelta(days=1)).isoformat()
    cursor = db.appointments.find({
        "appointment_date": tomorrow,
        "status": "confirmed",
        "reminder_sent": {"$ne": True},
    }, {"_id": 0})
    sent = 0
    failed = 0
    checked = 0
    async for appt in cursor:
        checked += 1
        ok = await send_reminder_email(appt)
        if ok:
            sent += 1
            await db.appointments.update_one(
                {"id": appt["id"]},
                {"$set": {"reminder_sent": True, "reminder_sent_at": datetime.now(timezone.utc).isoformat()}},
            )
        else:
            failed += 1
    logging.info(f"Reminder run: checked={checked}, sent={sent}, failed={failed}, target_date={tomorrow}")
    return {"date": tomorrow, "checked": checked, "sent": sent, "failed": failed}


async def reminder_scheduler():
    """Background worker — runs once per hour."""
    # Wait 30s after startup before first run
    await asyncio.sleep(30)
    while True:
        try:
            await process_reminders()
        except Exception as e:
            logging.error(f"Reminder scheduler error: {e}")
        await asyncio.sleep(3600)  # 1 hour


# ------------------- Public routes -------------------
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


@api_router.get("/testimonials", response_model=List[Testimonial])
async def list_testimonials_public():
    docs = await db.testimonials.find({"published": True}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return docs


@api_router.get("/booking/availability")
async def get_availability(date_iso: str):
    try:
        d = datetime.strptime(date_iso, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=400, detail="Format de date invalide")

    schedule = await get_schedule()
    if d.weekday() not in schedule["open_days"] or date_iso in schedule["holidays"]:
        return {"date": date_iso, "available": [], "booked": [], "closed": True}

    booked_docs = await db.appointments.find(
        {"appointment_date": date_iso, "status": {"$ne": "cancelled"}},
        {"_id": 0, "time_slot": 1},
    ).to_list(100)
    booked = {b["time_slot"] for b in booked_docs}
    available = [s for s in schedule["time_slots"] if s not in booked]
    return {"date": date_iso, "available": available, "booked": list(booked), "closed": False, "all_slots": schedule["time_slots"]}


@api_router.post("/appointments", response_model=Appointment)
async def create_appointment(payload: AppointmentCreate):
    if payload.service not in SERVICES:
        raise HTTPException(status_code=400, detail="Prestation invalide")
    schedule = await get_schedule()
    if payload.time_slot not in schedule["time_slots"]:
        raise HTTPException(status_code=400, detail="Créneau invalide")
    try:
        d = datetime.strptime(payload.appointment_date, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=400, detail="Date invalide")
    if d < date.today():
        raise HTTPException(status_code=400, detail="La date doit être future")
    if d.weekday() not in schedule["open_days"] or payload.appointment_date in schedule["holidays"]:
        raise HTTPException(status_code=400, detail="Le cabinet est fermé ce jour")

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
    appt.email_sent = await send_confirmation_email(appt)
    # Fire-and-forget admin notification (don't block patient response)
    asyncio.create_task(send_admin_notification(appt))
    await db.appointments.insert_one(appt.model_dump())
    return appt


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


@api_router.post("/newsletter/subscribe")
async def newsletter_subscribe(payload: NewsletterSubscribe):
    existing = await db.newsletter_subscribers.find_one({"email": payload.email})
    if existing:
        return {"status": "already_subscribed"}
    await db.newsletter_subscribers.insert_one({
        "id": str(uuid.uuid4()),
        "email": payload.email,
        "subscribed_at": datetime.now(timezone.utc).isoformat(),
    })
    return {"status": "ok"}


# ------------------- Auth -------------------
@api_router.get("/admin/setup-status")
async def admin_setup_status():
    count = await db.admins.count_documents({})
    return {"setup_done": count > 0}


@api_router.post("/admin/setup")
async def admin_setup(payload: AdminSetupInput):
    if await db.admins.count_documents({}) > 0:
        raise HTTPException(status_code=403, detail="Un administrateur existe déjà")
    if len(payload.password) < 8:
        raise HTTPException(status_code=400, detail="Mot de passe : 8 caractères minimum")
    admin = {
        "id": str(uuid.uuid4()),
        "email": payload.email.lower(),
        "name": payload.name or "Admin",
        "role": "admin",
        "password_hash": hash_password(payload.password),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.admins.insert_one(admin)
    token = create_access_token(admin["id"], admin["email"])
    return {"token": token, "admin": {"id": admin["id"], "email": admin["email"], "name": admin["name"], "role": "admin"}}


@api_router.post("/auth/login")
async def auth_login(payload: LoginInput):
    user = await db.admins.find_one({"email": payload.email.lower()})
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Identifiants incorrects")
    token = create_access_token(user["id"], user["email"])
    return {"token": token, "admin": {"id": user["id"], "email": user["email"], "name": user.get("name", "Admin"), "role": "admin"}}


@api_router.get("/auth/me")
async def auth_me(current=Depends(get_current_admin)):
    return {"id": current["id"], "email": current["email"], "name": current.get("name", "Admin"), "role": "admin"}


@api_router.post("/auth/change-password")
async def auth_change_password(payload: ChangePasswordInput, current=Depends(get_current_admin)):
    if len(payload.new_password) < 8:
        raise HTTPException(status_code=400, detail="Mot de passe : 8 caractères minimum")
    user = await db.admins.find_one({"id": current["id"]})
    if not user or not verify_password(payload.current_password, user["password_hash"]):
        raise HTTPException(status_code=400, detail="Mot de passe actuel incorrect")
    await db.admins.update_one(
        {"id": current["id"]},
        {"$set": {"password_hash": hash_password(payload.new_password)}},
    )
    return {"status": "ok"}


@api_router.post("/auth/forgot-password")
async def auth_forgot_password(payload: ForgotPasswordInput):
    user = await db.admins.find_one({"email": payload.email.lower()})
    # Always return success to avoid email enumeration
    if user:
        import secrets
        token = secrets.token_urlsafe(32)
        await db.password_reset_tokens.insert_one({
            "token": token,
            "user_id": user["id"],
            "email": user["email"],
            "expires_at": (datetime.now(timezone.utc) + timedelta(hours=1)).isoformat(),
            "used": False,
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        frontend_url = os.environ.get("FRONTEND_URL", "")
        reset_url = f"{frontend_url}/admin/reset-password?token={token}"
        sent = await send_password_reset_email(user["email"], reset_url)
        # Log to console in all cases for sandbox/dev visibility
        logging.info(f"Password reset link for {user['email']} (sent={sent}): {reset_url}")
    return {"status": "ok"}


@api_router.post("/auth/reset-password")
async def auth_reset_password(payload: ResetPasswordInput):
    if len(payload.new_password) < 8:
        raise HTTPException(status_code=400, detail="Mot de passe : 8 caractères minimum")
    doc = await db.password_reset_tokens.find_one({"token": payload.token, "used": False})
    if not doc:
        raise HTTPException(status_code=400, detail="Lien invalide ou déjà utilisé")
    expires = datetime.fromisoformat(doc["expires_at"])
    if expires < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Lien expiré, recommencez la procédure")
    await db.admins.update_one(
        {"id": doc["user_id"]},
        {"$set": {"password_hash": hash_password(payload.new_password)}},
    )
    await db.password_reset_tokens.update_one(
        {"token": payload.token},
        {"$set": {"used": True, "used_at": datetime.now(timezone.utc).isoformat()}},
    )
    return {"status": "ok"}


# ------------------- Admin routes -------------------
@api_router.get("/admin/appointments", response_model=List[Appointment])
async def admin_list_appointments(current=Depends(get_current_admin)):
    docs = await db.appointments.find({}, {"_id": 0}).sort("appointment_date", -1).to_list(1000)
    return docs


@api_router.patch("/admin/appointments/{appointment_id}", response_model=Appointment)
async def admin_update_appointment(appointment_id: str, payload: AppointmentUpdate, current=Depends(get_current_admin)):
    if payload.status not in {"confirmed", "cancelled", "done"}:
        raise HTTPException(status_code=400, detail="Statut invalide")
    result = await db.appointments.find_one_and_update(
        {"id": appointment_id},
        {"$set": {"status": payload.status}},
        return_document=True,
        projection={"_id": 0},
    )
    if not result:
        raise HTTPException(status_code=404, detail="RDV introuvable")
    return result


@api_router.delete("/admin/appointments/{appointment_id}")
async def admin_delete_appointment(appointment_id: str, current=Depends(get_current_admin)):
    res = await db.appointments.delete_one({"id": appointment_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="RDV introuvable")
    return {"status": "deleted"}


# Testimonials admin
@api_router.get("/admin/testimonials", response_model=List[Testimonial])
async def admin_list_testimonials(current=Depends(get_current_admin)):
    docs = await db.testimonials.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return docs


@api_router.post("/admin/testimonials", response_model=Testimonial)
async def admin_create_testimonial(payload: TestimonialInput, current=Depends(get_current_admin)):
    t = Testimonial(**payload.model_dump())
    await db.testimonials.insert_one(t.model_dump())
    return t


@api_router.patch("/admin/testimonials/{tid}", response_model=Testimonial)
async def admin_update_testimonial(tid: str, payload: TestimonialInput, current=Depends(get_current_admin)):
    result = await db.testimonials.find_one_and_update(
        {"id": tid},
        {"$set": payload.model_dump()},
        return_document=True,
        projection={"_id": 0},
    )
    if not result:
        raise HTTPException(status_code=404, detail="Témoignage introuvable")
    return result


@api_router.delete("/admin/testimonials/{tid}")
async def admin_delete_testimonial(tid: str, current=Depends(get_current_admin)):
    res = await db.testimonials.delete_one({"id": tid})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Témoignage introuvable")
    return {"status": "deleted"}


# Schedule admin
@api_router.get("/admin/schedule")
async def admin_get_schedule(current=Depends(get_current_admin)):
    return await get_schedule()


@api_router.put("/admin/schedule")
async def admin_update_schedule(payload: ScheduleSettings, current=Depends(get_current_admin)):
    # Basic validation
    for d in payload.open_days:
        if d < 0 or d > 6:
            raise HTTPException(status_code=400, detail="Jour invalide (0=Lun ... 6=Dim)")
    for s in payload.time_slots:
        try:
            datetime.strptime(s, "%H:%M")
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Créneau invalide : {s}")
    for h in payload.holidays:
        try:
            datetime.strptime(h, "%Y-%m-%d")
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Date fériée invalide : {h}")

    data = payload.model_dump()
    data["id"] = "schedule"
    await db.settings.update_one({"id": "schedule"}, {"$set": data}, upsert=True)
    return data


# Newsletter admin
@api_router.get("/admin/newsletter")
async def admin_list_subscribers(current=Depends(get_current_admin)):
    docs = await db.newsletter_subscribers.find({}, {"_id": 0}).sort("subscribed_at", -1).to_list(5000)
    return docs


@api_router.delete("/admin/newsletter/{sid}")
async def admin_delete_subscriber(sid: str, current=Depends(get_current_admin)):
    res = await db.newsletter_subscribers.delete_one({"id": sid})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Abonné introuvable")
    return {"status": "deleted"}


# Stats
@api_router.get("/admin/stats")
async def admin_stats(current=Depends(get_current_admin)):
    today_iso = date.today().isoformat()
    tomorrow_iso = (date.today() + timedelta(days=1)).isoformat()
    return {
        "appointments_total": await db.appointments.count_documents({}),
        "appointments_upcoming": await db.appointments.count_documents({
            "appointment_date": {"$gte": today_iso},
            "status": {"$ne": "cancelled"},
        }),
        "appointments_done": await db.appointments.count_documents({"status": "done"}),
        "appointments_tomorrow": await db.appointments.count_documents({
            "appointment_date": tomorrow_iso,
            "status": "confirmed",
        }),
        "testimonials": await db.testimonials.count_documents({}),
        "subscribers": await db.newsletter_subscribers.count_documents({}),
        "messages": await db.contact_messages.count_documents({}),
    }


@api_router.post("/admin/reminders/run")
async def admin_run_reminders(current=Depends(get_current_admin)):
    """Manually trigger the 24h reminder job."""
    return await process_reminders()


# ------------------- Mount -------------------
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
    await seed_data()
    asyncio.create_task(reminder_scheduler())


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
