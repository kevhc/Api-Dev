const mongoose = require("mongoose");

const FormularioSchema = new mongoose.Schema(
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
    codigo: {
      type: String,
      required: true,
      trim: true,
    },
    id_productor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Productor",
      required: true,
    },
    id_certificados: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Certificado",
        required: true,
      },
    ],
    id_parcelas: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Parcela",
        required: true,
      },
    ],
    fecha: {
      type: Date,
      required: true,
      default: Date.now,
    },
    estado: {
      type: Number,
      enum: [0, 1],
      default: 1,
    },
    id_usuario: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Usuario",
      required: true,
    },
    // 📶 Offline
    sincronizado: { type: Boolean, default: true },
    fecha_sync: { type: Date, default: null },
  },
  { timestamps: true }
);

// Índices
FormularioSchema.index({ id_empresa: 1, createdAt: -1 });
FormularioSchema.index({ id_empresa: 1, codigo: 1 }, { unique: true });

module.exports = mongoose.model("Formulario", FormularioSchema);
