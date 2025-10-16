const mongoose = require("mongoose");

const PreguntaSchema = new mongoose.Schema(
  {
    uuid: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    id_empresa: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Empresa",
      required: true,
      index: true,
    },
    pregunta: {
      type: String,
      required: true,
      trim: true,
    },
    estado: {
      type: Number,
      enum: [0, 1], // 0: Inactivo, 1: Activo
      default: 1,
      required: true,
    },
    // 📶 Offline
    sincronizado: { type: Boolean, default: true },
    fecha_sync: { type: Date, default: null },
  },
  { timestamps: true }
);

PreguntaSchema.index({ id_empresa: 1, createdAt: -1 });
PreguntaSchema.index({ id_empresa: 1, pregunta: 1 }, { unique: true });

module.exports = mongoose.model("Pregunta", PreguntaSchema);
