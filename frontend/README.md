# Nubifact – Frontend

Interfaz web para la plataforma SaaS de facturación electrónica colombiana. Construida con **React 19 + Vite + TailwindCSS**, consume la API del backend mediante Axios.

---

## Tecnologías principales

| Capa | Tecnología |
|---|---|
| UI | React 19 + JSX |
| Build | Vite 8 |
| Estilos | TailwindCSS 4 |
| Rutas | React Router DOM 7 |
| HTTP | Axios |
| Gráficas | Recharts |
| PDF / impresión | jsPDF, html2canvas, React PDF, print-js |
| QR | qrcode.react |
| Alertas | SweetAlert2 |
| Iconos | Lucide React |

---

## Instalación

### Requisitos previos
- Node.js 18+ y npm

### Pasos

```bash
# 1. Entrar al directorio
cd frontend

# 2. Instalar dependencias
npm install

# 3. Configurar variables de entorno (si aplica)
cp .env.example .env   # completar la URL del backend, etc.

# 4. Arrancar el servidor de desarrollo
npm run dev
```

La app queda disponible en `http://localhost:5173`.

### Otros comandos

```bash
npm run build    # Compilar para producción (genera /dist)
npm run preview  # Vista previa del build de producción
npm run lint     # Revisar calidad del código con ESLint
```

---

## Variables de entorno (`.env`)

```env
VITE_API_URL=http://localhost:8000
```

> **Nunca subas el `.env` real al repositorio.** Está incluido en `.gitignore`.

---

## Estructura relevante

```
src/
├── pages/          # Vistas principales (facturas, clientes, pagos, admin…)
├── components/     # Componentes reutilizables
├── context/        # Estado global: AuthContext, AdminAuthContext, CatalogsContext
├── services/       # Llamadas a la API (capa de abstracción sobre Axios)
├── hooks/          # Custom hooks
├── utils/          # Funciones auxiliares
└── constants/      # Constantes de la app
```

---

## Aspectos a tener en cuenta

- **Backend corriendo**: el frontend necesita el backend en `http://localhost:8000` (o lo que definas en `VITE_API_URL`) para funcionar.
- **Autenticación doble**: hay dos flujos separados — usuarios normales (`/login`) y administradores (`/admin/login`). Cada uno tiene su propio contexto y token.
- **Catálogos DIAN**: el `CatalogsContext` precarga los catálogos al iniciar sesión; si el backend no responde, muchos formularios quedarán sin opciones.
- **Generación de PDF**: usa `jsPDF` + `html2canvas`; en pantallas con alto DPI puede variar el resultado. Revisar si el cliente reporta diferencias en la exportación.
- **Build de producción**: el `/dist` generado por Vite se puede servir con Nginx, Vercel, o cualquier CDN estático. Asegúrate de configurar el redireccionamiento de rutas al `index.html` para que React Router funcione correctamente.
