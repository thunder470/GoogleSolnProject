const mongoose = require("mongoose");
const { Schema } = mongoose;

const userSchema = new Schema(
  {
    name: {
      type: String,
      trim: true,
      maxlength: 100
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true
    },
    password: {
      type: String,
      required: true
    },
    isVerified: { type: Boolean, default: false },
    isProfileComplete: { type: Boolean, default: false },
    profileCompleted: { type: Boolean, default: false },
    skills: { type: [String], default: [] },
    interests: { type: [String], default: [] },
    availability: { type: String, trim: true },
    location: {
      address: { type: String, trim: true }
    },
    stats: {
      peopleHelped: { type: Number, default: 0, min: 0 },
      hoursContributed: { type: Number, default: 0, min: 0 },
      tasksCompleted: { type: Number, default: 0, min: 0 }
    },
    rankingScore: { type: Number, default: 0 }
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.password;
        return ret;
      }
    }
  }
);

userSchema.pre("save", function preSave(next) {
  if (this.isModified("isProfileComplete")) {
    this.profileCompleted = this.isProfileComplete;
  } else if (this.isModified("profileCompleted")) {
    this.isProfileComplete = this.profileCompleted;
  }

  if (this.stats) {
    this.rankingScore =
      (this.stats.peopleHelped || 0) * 5 +
      (this.stats.hoursContributed || 0) * 2 +
      (this.stats.tasksCompleted || 0) * 3;
  }
  next();
});

module.exports = mongoose.model("User", userSchema);
