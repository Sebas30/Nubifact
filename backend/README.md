# Nubifact – Backend

API REST para la plataforma SaaS de gestión empresarial y facturación electrónica colombiana. Construida con **FastAPI + Python**, conectada a **MySQL** e integrada con **Factus** (DIAN) y **Wompi** (pagos).

---

## Tecnologías principales

| Capa | Tecnología |
|---|---|
| Framework | FastAPI |
| Base de datos | MySQL + SQLAlchemy ORM |
| Autenticación | JWT (python-jose + passlib/bcrypt) |
| Facturación | API Factus (DIAN) |
| Pagos | Wompi (suscripciones y empresas) |
| Config | pydantic-settings |

---

## Instalación

### Requisitos previos
- Python 3.10+
- MySQL corriendo localmente (o en un servidor)
- Credenciales de Factus y Wompi

### Pasos

```bash
# 1. Clonar el repositorio y entrar al directorio
cd backend

# 2. Crear y activar el entorno virtual
python -m venv venv
# Windows
venv\Scripts\activate
# Linux / macOS
source venv/bin/activate

# 3. Instalar dependencias
pip install -r requirements.txt

# 4. Configurar variables de entorno
cp .env.example .env   # completar con tus valores reales

# 5. Levantar el servidor de desarrollo
uvicorn app.main:app --reload
```

La API queda disponible en `http://localhost:8000`.  
Documentación interactiva: `http://localhost:8000/docs`

---

## Variables de entorno (`.env`)

```env
DATABASE_URL=mysql+pymysql://usuario:contraseña@localhost/nombre_bd

SECRET_KEY=tu_clave_secreta_jwt
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

FACTUS_CLIENT_ID=...
FACTUS_CLIENT_SECRET=...
FACTUS_USERNAME=...
FACTUS_PASSWORD=...

WOMPI_PUBLIC_KEY=...
WOMPI_PRIVATE_KEY=...
WOMPI_EVENTS_KEY=...
WOMPI_INTEGRITY_KEY=...
```

> **Nunca subas el `.env` real al repositorio.** Está incluido en `.gitignore`.

---

## Endpoints principales

| Prefijo | Descripción |
|---|---|
| `/api/auth` | Registro, login y tokens JWT |
| `/api/invoices` | Gestión de facturas electrónicas |
| `/api/credit-notes` | Notas crédito |
| `/api/adjustment-notes` | Notas de ajuste |
| `/api/support-documents` | Documentos soporte |
| `/api/clients` | Gestión de clientes |
| `/api/products` | Inventario / productos |
| `/api/payments` | Pagos con Wompi |
| `/api/subscriptions` | Suscripciones al plan SaaS |
| `/api/users` | Administración de usuarios |
| `/api/admin` | Panel administrativo |
| `/api/profile` | Perfil de usuario |
| `/api/catalogs` | Catálogos DIAN (unidades, impuestos, etc.) |

---

## Aspectos a tener en cuenta

- **CORS**: solo se acepta `http://localhost:5173` en desarrollo. Ajustar en `app/main.py` para producción.
- **Archivos subidos**: se sirven desde `/uploads` como archivos estáticos. Asegúrate de que la carpeta exista y tenga permisos de escritura.
- **Factus sandbox**: por defecto las credenciales apuntan al entorno de pruebas de Factus. Cambiarlas a producción cuando corresponda.
- **Wompi**: hay dos configuraciones separadas (suscripciones de la plataforma y pagos de las empresas cliente). Verificar las llaves de cada entorno.
