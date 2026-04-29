# Nubifact

Plataforma SaaS de facturación electrónica colombiana. Permite emitir facturas, notas crédito, documentos soporte y notas de ajuste mediante integración con la API de Factus (DIAN). Incluye gestión de clientes, inventario, pagos con Wompi y panel administrativo multi-empresa.

---

## Estructura del repositorio

```
nubifact/
├── backend/    # API REST — FastAPI + Python + MySQL
└── frontend/   # Interfaz web — React 19 + Vite + TailwindCSS
```

Cada carpeta tiene su propio README con instrucciones detalladas de instalación y configuración.

---

## Inicio rápido

Necesitas tener corriendo **ambos proyectos** al mismo tiempo.

### 1. Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # Linux / macOS
pip install -r requirements.txt
cp .env.example .env          # completar con tus credenciales
uvicorn app.main:app --reload
```

API disponible en `http://localhost:8000` — docs en `http://localhost:8000/docs`

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

App disponible en `http://localhost:5173`

---

## Requisitos

| Herramienta | Versión mínima |
|---|---|
| Python | 3.10+ |
| Node.js | 18+ |
| MySQL | 8.0+ |

---

## Variables de entorno

Cada proyecto requiere su propio archivo `.env` (nunca se suben al repositorio).  
Consulta el README de cada carpeta para ver las variables necesarias.

---

## Integraciones externas

- **[Factus](https://factus.com.co)** — emisión de documentos electrónicos ante la DIAN
- **[Wompi](https://wompi.com)** — pasarela de pagos para suscripciones y cobros a empresas
