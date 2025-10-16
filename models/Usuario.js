const mongoose = require("mongoose");

const UsuarioSchema = new mongoose.Schema(
  {
    uuid: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    id_empresa: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Empresa",
      required: function () {
        return this.rol !== 2; // 👑 obligatorio si NO es SuperAdmin
      },
      index: true,
    },
    nombre: { type: String, required: true, trim: true },
    apellido: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, trim: true },
    telefono: { type: String, default: "" },
    usuario: { type: String, required: true, unique: true, trim: true },
    clave: { type: String, required: true },

    foto: { type: String, default: null },
    foto_firma: { type: String, default: null },

    ultima_conexion: { type: Date },

    estado: {
      type: Number,
      enum: [0, 1], // 0 = Inactivo, 1 = Activo
      default: 1,
      required: true,
    },

    rol: {
      type: Number,
      required: true,
      enum: [0, 1, 2], // 0 = Usuario, 1 = Admin, 2 = SuperAdmin
    },

    // 🔔 Tokens de dispositivos (notificaciones push)
    deviceTokens: {
      type: [String],
      default: [],
    },

    // 📶 Flags para offline/sincronización
    sincronizado: { type: Boolean, default: true },
    fecha_sync: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Usuario", UsuarioSchema);
