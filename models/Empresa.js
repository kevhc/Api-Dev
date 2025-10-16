const mongoose = require("mongoose");

const EmpresaSchema = new mongoose.Schema(
  {
    uuid: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    ruc: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 11,
    },
    razon_social: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    logo: { type: String, default: null },
    direccion: { type: String, default: "" },
    telefono: { type: String, default: "" },
    estado: {
      type: Number,
      enum: [0, 1], // 0 = inactivo, 1 = activo
      default: 1,
      required: true,
    },
    // 📶 Offline
    sincronizado: { type: Boolean, default: true },
    fecha_sync: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Empresa", EmpresaSchema);
