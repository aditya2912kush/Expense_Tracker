const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const budgetSchema = new mongoose.Schema(
  {
    category: { type: String, required: true },
    monthlyLimit: { type: Number, required: true }
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    currency: { type: String, default: 'USD' },
    budgets: { type: [budgetSchema], default: [] }
  },
  { timestamps: true }
);

userSchema.methods.setPassword = async function (plainPassword) {
  const salt = await bcrypt.genSalt(10);
  this.passwordHash = await bcrypt.hash(plainPassword, salt);
};

userSchema.methods.verifyPassword = function (plainPassword) {
  return bcrypt.compare(plainPassword, this.passwordHash);
};

userSchema.methods.toSafeJSON = function () {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    currency: this.currency,
    budgets: this.budgets
  };
};

module.exports = mongoose.model('User', userSchema);
