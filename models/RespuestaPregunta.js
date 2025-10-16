const mongoose = require("mongoose");

const RespuestaPreguntaSchema = new mongoose.Schema(
  {
    uuid: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },

    id_empresa: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Empresa",
      required: true,
      index: true,
    },

    id_formulario: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Formulario",
      required: true,
      index: true,
    },

    id_pregunta: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Pregunta",
      required: true,
      index: true,
    },

    opcion: {
      type: String,
      enum: ["Sí cumple", "No cumple", "No Aplica"],
      required: true,
    },

    observacion: { type: String, default: "", trim: true },

    estado: { type: Number, enum: [0, 1], default: 1, required: true },

    // 📶 Offline
    sincronizado: { type: Boolean, default: true },
    fecha_sync: { type: Date, default: null },
  },
  { timestamps: true }
);

RespuestaPreguntaSchema.index(
  { id_empresa: 1, id_formulario: 1, id_pregunta: 1 },
  { unique: true }
);

module.exports = mongoose.model("RespuestaPregunta", RespuestaPreguntaSchema);
