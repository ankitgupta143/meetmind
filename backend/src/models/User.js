import mongoose from "mongoose";

const { Schema } = mongoose;

const userSchema = new Schema(
  {
    // ─────────────────────────────
    // Identity
    // ─────────────────────────────

    firstName: {
      type: String,
      required: [true, "First name is required"],
      trim: true,
      maxlength: [50, "First name cannot exceed 50 characters"],
    },

    lastName: {
      type: String,
      required: [true, "Last name is required"],
      trim: true,
      maxlength: [50, "Last name cannot exceed 50 characters"],
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: [254, "Email cannot exceed 254 characters"],
    },

    // ─────────────────────────────
    // Authentication
    // ─────────────────────────────

    passwordHash: {
      type: String,
      select: false,
      required: function () {
        return this.authProvider === "local";
      },
    },

    passwordResetToken: {
      type: String,
      select: false,
      default: null,
    },

    passwordResetExpires: {
      type: Date,
      select: false,
      default: null,
    },

    authProvider: {
      type: String,
      enum: ["local", "google", "github"],
      default: "local",
    },

    googleId: {
      type: String,
      default: null,
      index: {
        unique: true,
        partialFilterExpression: { googleId: { $type: "string" } },
      },
    },

    githubId: {
      type: String,
      default: null,
      index: {
        unique: true,
        partialFilterExpression: { githubId: { $type: "string" } },
      },
    },

    emailVerifiedAt: {
      type: Date,
      default: null,
    },

    // Local accounts verified before ownership checks require a password reset.
    identityVerificationVersion: { type: Number, default: 0 },
    authVersion: { type: Number, default: 0 },
    dailyUsage: {
      day: String,
      uploads: { type: Number, default: 0 },
      processing: { type: Number, default: 0 },
      assistant: { type: Number, default: 0 },
    },

    emailVerificationToken: {
      type: String,
      select: false,
      default: null,
    },

    emailVerificationExpires: {
      type: Date,
      select: false,
      default: null,
    },

    twoFactor: {
      enabled: {
        type: Boolean,
        default: false,
      },
      secret: {
        type: String,
        select: false,
        default: null,
      },
      tempSecret: {
        type: String,
        select: false,
        default: null,
      },
      backupCodes: [
        {
          codeHash: { type: String, select: false },
          usedAt: { type: Date, default: null },
        },
      ],
      enabledAt: {
        type: Date,
        default: null,
      },
    },

    // ─────────────────────────────
    // Account
    // ─────────────────────────────

    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },

    status: {
      type: String,
      enum: ["active", "suspended", "deleting", "deleted"],
      default: "active",
    },

    onboardingCompleted: {
      type: Boolean,
      default: false,
    },

    onboarding: {
      role: {
        type: String,
        default: null,
        trim: true,
      },
      platform: {
        type: String,
        default: null,
        trim: true,
      },
      connectedApps: {
        type: [String],
        default: [],
      },
      preferredIntegrations: {
        type: [String],
        default: [],
      },
      completedAt: {
        type: Date,
        default: null,
      },
    },

    lastLoginAt: {
      type: Date,
      default: null,
    },

    deletedAt: {
      type: Date,
      default: null,
    },

    activeUploads: {
      type: [{ _id: false, token: String, expiresAt: Date }],
      default: undefined,
      select: false,
    },

    // ─────────────────────────────
    // Profile
    // ─────────────────────────────

    profile: {
      phone: {
        type: String,
        trim: true,
        default: null,
        maxlength: [30, "Phone number cannot exceed 30 characters"],
      },

      company: {
        type: String,
        trim: true,
        default: null,
        maxlength: [100, "Company name cannot exceed 100 characters"],
      },

      jobTitle: {
        type: String,
        trim: true,
        default: null,
        maxlength: [100, "Job title cannot exceed 100 characters"],
      },

      country: {
        type: String,
        trim: true,
        default: null,
        maxlength: [100, "Country cannot exceed 100 characters"],
      },
    },

    avatar: {
      url: {
        type: String,
        default: null,
      },

      publicId: {
        type: String,
        default: null,
      },
    },

    // ─────────────────────────────
    // User Settings
    // ─────────────────────────────

    settings: {
      appearance: {
        theme: {
          type: String,
          enum: ["light", "dark", "system"],
          default: "system",
        },

        accentColor: {
          type: String,
          default: "indigo",
        },

        animations: {
          type: Boolean,
          default: true,
        },

        compactView: {
          type: Boolean,
          default: false,
        },
      },

      localization: {
        language: {
          type: String,
          default: "en",
        },

        timezone: {
          type: String,
          default: "UTC",
        },
      },

      notifications: {
        email: {
          type: Boolean,
          default: true,
        },

        push: {
          type: Boolean,
          default: true,
        },

        inApp: {
          type: Boolean,
          default: true,
        },

        meetingReady: {
          type: Boolean,
          default: true,
        },

        summaryReady: {
          type: Boolean,
          default: true,
        },

        mentions: {
          type: Boolean,
          default: true,
        },

        weeklyDigest: {
          type: Boolean,
          default: true,
        },

        workspaceUpdates: {
          type: Boolean,
          default: true,
        },
      },

      ai: {
        model: {
          type: String,
          default: "gemini-flash",
        },

        summaryStyle: {
          type: String,
          enum: ["short", "balanced", "detailed"],
          default: "balanced",
        },

        responseTone: {
          type: String,
          enum: ["professional", "friendly", "concise"],
          default: "professional",
        },

        autoSummary: {
          type: Boolean,
          default: true,
        },

        autoActionItems: {
          type: Boolean,
          default: true,
        },

        autoDecisions: {
          type: Boolean,
          default: true,
        },

        autoAnalytics: {
          type: Boolean,
          default: true,
        },
      },
    },
  },
  {
    timestamps: true,
  },
);

const User = mongoose.model("User", userSchema);

export default User;
