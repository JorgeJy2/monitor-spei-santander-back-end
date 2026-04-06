const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    bankKey: { type: String, required: true, index: true },
    type: {
      type: String,
      required: true,
      enum: ['DESCONEXION', 'RECONEXION'],
      index: true,
    },
    previousFlag: { type: String },
    newFlag: { type: String },
    meta: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

eventSchema.index({ createdAt: -1 });
eventSchema.index({ bankKey: 1, createdAt: -1 });

module.exports = mongoose.model('Event', eventSchema);
