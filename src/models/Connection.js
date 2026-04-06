const mongoose = require('mongoose');

const connectionSchema = new mongoose.Schema(
  {
    bankKey: { type: String, required: true, unique: true, index: true },
    nombre: { type: String, required: true },
    flag_conexion: { type: String, required: true },
    periodo: { type: String },
    disconnectedAt: { type: Date, default: null },
    alertEmailSent: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Connection', connectionSchema);
