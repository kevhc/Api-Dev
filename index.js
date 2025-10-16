const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const helmet = require("helmet");
const cors = require("cors");
const multer = require("multer"); // NUEVO
require("dotenv").config();

// Importar rutas
const notesRouter = require("./routes/notes");
const certificadosRouter = require("./routes/certificadoRoutes");
const parcelasRouter = require("./routes/parcelaRoutes");
const preguntasRouter = require("./routes/preguntaRoutes");
const productoresRouter = require("./routes/productorRoutes");
const authRoutes = require("./routes/authRoutes");
const usuarioRoutes = require("./routes/usuarioRoutes");
const formularioRoutes = require("./routes/formularioRoutes");
const respuestaPreguntaRoutes = require("./routes/respuestapreguntaRoutes");
const empresaRoutes = require("./routes/empresaRoutes");

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ limit: "10mb", extended: true }));

// Configurar las carpetas estáticas para servir archivos subidos
app.use("/uploads", express.static("uploads"));
app.use(
  "/uploads/productores",
  express.static(path.join(__dirname, "uploads", "productores"))
);
app.use(
  "/uploads/usuarios",
  express.static(path.join(__dirname, "uploads", "usuarios"))
);
// Añadir la carpeta de firmas
app.use(
  "/uploads/firma_usuario",
  express.static(path.join(__dirname, "uploads", "firma_usuario"))
);
// Añadir la carpeta de los pdf
app.use(
  "/uploads/certificados",
  express.static(path.join(__dirname, "uploads", "certificados"))
);
// Añadir la carpeta a las parcelas
app.use(
  "/uploads/parcelas",
  express.static(path.join(__dirname, "uploads", "parcelas"))
);

app.use(
  "/uploads/empresa",
  express.static(path.join(__dirname, "uploads", "empresa"))
);

// Seguridad básica
app.use(helmet());

// CORS (si necesitas permitir peticiones desde diferentes dominios)

app.use(
  cors({
    origin: "*", // 🔥 Permitir todas las solicitudes (prueba con '*' primero)
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Conexión a MongoDB
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected successfully"))
  .catch((err) => console.error("MongoDB connection error:", err));
console.log("Mongo URI:", process.env.MONGO_URI);
console.log("JWT Secret:", process.env.JWT_SECRET);
console.log("Salt Rounds:", process.env.SALT_ROUNDS);

// Usar las rutas de notas
app.use("/notes", notesRouter);

// Usar las rutas de certificados
app.use("/certificados", certificadosRouter);

// Usar las rutas de parcelas
app.use("/parcelas", parcelasRouter);

// Usar las rutas de preguntas
app.use("/preguntas", preguntasRouter);

// Usar las rutas de productores
app.use("/productores", productoresRouter);

// Usar las rutas de usuarios
app.use("/usuarios", usuarioRoutes);

// Usar las rutas de autenticación
app.use("/auth", authRoutes);

// Usar las rutas de formulario
app.use("/formularios", formularioRoutes);

// Usar las rutas de respuesta_pregunta
app.use("/respuestas", respuestaPreguntaRoutes);

// Usar las rutas de respuesta_pregunta
app.use("/empresas", empresaRoutes);

// Ruta simple
app.get("/", (req, res) => {
  res.send("Hola mundo querido");
});

// Manejo de errores 404
app.use((req, res, next) => {
  res.status(404).json({ message: "Not Found" });
});

// Manejo de errores generales
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: "Something went wrong" });
});

// Iniciar el servidor
app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
