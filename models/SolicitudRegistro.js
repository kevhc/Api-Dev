const mongoose = require("mongoose");

const SolicitudRegistroSchema = new mongoose.Schema(
  {
    uuid: { type: String, required: true, unique: true, index: true },
    nombre: { type: String, required: true },
    apellido: { type: String, required: true },
    email: { type: String, required: true, unique: true, trim: true },
    telefono: { type: String, default: "" },
    usuario: { type: String, required: true, unique: true, trim: true },
    clave: { type: String, required: true }, // guardada ya hasheada
    estado: {
      type: String,
      enum: ["pendiente", "aceptada", "rechazada"],
      default: "pendiente",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("SolicitudRegistro", SolicitudRegistroSchema);
