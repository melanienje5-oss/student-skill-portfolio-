import { TRPCError } from "@trpc/server";
import { and, asc, count, eq, sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { achievements, certificates, profiles, projects, skills, users } from "../drizzle/schema";
import { destroyStudentSession, createStudentSession } from "./studentAuth";
import { hashPassword, verifyPassword } from "./passwords";
import { saveStudentUpload } from "./studentUploads";
import { getDb } from "./db";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";

const category = z.enum([
  "Technical Skills",
  "Communication Skills",
  "Leadership Skills",
  "Problem-solving Skills",
  "Creative Skills",
  "Other Skills",
]);

function databaseOrFail() {
  return getDb().then(db => {
    if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "The database is unavailable. Configure DATABASE_URL and run migrations." });
    return db;
  });
}

function isDuplicateKey(error: unknown, visited = new Set<object>()): boolean {
  if (!error || typeof error !== "object" || visited.has(error)) return false;
  visited.add(error);
  const databaseError = error as { code?: unknown; errno?: unknown; cause?: unknown };
  if (["ER_DUP_ENTRY", "SQLITE_CONSTRAINT_UNIQUE"].includes(String(databaseError.code)) || Number(databaseError.errno) === 1062) return true;
  return isDuplicateKey(databaseError.cause, visited);
}

function safeUser(user: typeof users.$inferSelect) {
  return { id: user.id, name: user.name ?? "Student", email: user.email ?? "", university: user.university ?? "", course: user.course ?? "" };
}

function makeSlug(name: string) {
  const stem = name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 44) || "student";
  return `${stem}-${randomUUID().slice(0, 8)}`;
}

function safeAssetAddress(value: string) {
  if (!value || value.startsWith("/manus-storage/") || value.startsWith("/uploads/")) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
}

function safeProjectLink(value: string) {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return (parsed.protocol === "https:" || parsed.protocol === "http:") && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
}

const registrationInput = z.object({
  fullName: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(320),
  password: z.string().min(8).max(128),
  confirmPassword: z.string().min(8).max(128),
  university: z.string().trim().min(2).max(255),
  course: z.string().trim().min(2).max(255),
}).superRefine((value, context) => {
  if (value.password !== value.confirmPassword) context.addIssue({ code: "custom", path: ["confirmPassword"], message: "Passwords do not match." });
});

const profileInput = z.object({
  fullName: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(320),
  university: z.string().trim().min(2).max(255),
  course: z.string().trim().min(2).max(255),
  bio: z.string().max(1600).default(""),
  yearOfStudy: z.string().max(80).default(""),
  location: z.string().max(180).default(""),
  professionalContact: z.string().max(320).default(""),
  emailPublic: z.boolean().default(false),
  professionalContactPublic: z.boolean().default(false),
  education: z.string().max(1800).default(""),
  photoUrl: z.string().max(2048).default("").refine(safeAssetAddress, "Choose an uploaded image or a safe HTTPS image address."),
});

const skillInput = z.object({
  name: z.string().trim().min(1).max(160),
  category,
  description: z.string().max(1000).default(""),
  proficiency: z.string().max(48).default(""),
});

const projectInput = z.object({
  title: z.string().trim().min(1).max(180),
  description: z.string().trim().min(1).max(8000),
  technologies: z.string().max(1000).default(""),
  contribution: z.string().max(2000).default(""),
  imageUrl: z.string().max(2048).default("").refine(safeAssetAddress, "Choose an uploaded image or a safe HTTPS image address."),
  projectUrl: z.string().max(2048).default("").refine(safeProjectLink, "Project links must use HTTP or HTTPS."),
  completedAt: z.string().max(10).default(""),
});

const certificateInput = z.object({
  title: z.string().trim().min(1).max(180),
  organization: z.string().trim().min(1).max(180),
  dateReceived: z.string().min(4).max(10),
  description: z.string().max(2000).default(""),
  documentUrl: z.string().max(2048).default("").refine(safeAssetAddress, "Choose an uploaded certificate or a safe HTTPS document address."),
});

const achievementInput = z.object({
  title: z.string().trim().min(1).max(180),
  description: z.string().trim().min(1).max(4000),
  date: z.string().min(4).max(10),
  organization: z.string().max(180).default(""),
});

export const appRouter = router({
  system: systemRouter,

  uploads: router({
    upload: protectedProcedure.input(z.object({
      purpose: z.enum(["profile", "project", "certificate"]),
      mimeType: z.string().max(100),
      dataBase64: z.string().min(1).max(7_100_000),
    })).mutation(async ({ input, ctx }) => {
      try {
        const url = await saveStudentUpload(ctx.user.id, input.purpose, input.mimeType, input.dataBase64);
        return { url };
      } catch (error) {
        throw new TRPCError({ code: "BAD_REQUEST", message: error instanceof Error ? error.message : "Upload failed." });
      }
    }),
  }),

  auth: router({
    me: publicProcedure.query(async ({ ctx }) => {
      if (!ctx.user) return null;
      const db = await databaseOrFail();
      const [profile] = await db.select().from(profiles).where(eq(profiles.userId, ctx.user.id)).limit(1);
      return { ...safeUser(ctx.user), profile: profile ? { ...profile, userId: undefined } : null };
    }),

    register: publicProcedure.input(registrationInput).mutation(async ({ input, ctx }) => {
      const db = await databaseOrFail();
      const email = input.email.toLowerCase();
      try {
        const created = await db.transaction(async tx => {
          const [insertResult] = await tx.insert(users).values({
            openId: `student-${randomUUID()}`,
            name: input.fullName,
            email,
            passwordHash: await hashPassword(input.password),
            university: input.university,
            course: input.course,
            loginMethod: "email",
            role: "user",
            lastSignedIn: new Date(),
          });
          const userId = Number(insertResult.insertId);
          const publicSlug = makeSlug(input.fullName);
          await tx.insert(profiles).values({ userId, publicSlug, isPublished: false, emailPublic: false, professionalContactPublic: false });
          return { id: userId, name: input.fullName, email, university: input.university, course: input.course };
        });
        await createStudentSession(created.id, ctx.res);
        return { success: true, user: created };
      } catch (error) {
        if (isDuplicateKey(error)) throw new TRPCError({ code: "CONFLICT", message: "An account with this email already exists." });
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Account registration failed. Please check your details and try again." });
      }
    }),

    login: publicProcedure.input(z.object({ email: z.string().trim().email().max(320), password: z.string().min(1).max(128) })).mutation(async ({ input, ctx }) => {
      try {
        const db = await databaseOrFail();
        const [user] = await db.select().from(users).where(eq(users.email, input.email.toLowerCase())).limit(1);
        if (!user || !(await verifyPassword(input.password, user.passwordHash))) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Email or password is incorrect." });
        }
        await db.update(users).set({ lastSignedIn: new Date() }).where(eq(users.id, user.id));
        await createStudentSession(user.id, ctx.res);
        return { success: true, user: safeUser(user) };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Sign-in is temporarily unavailable. Please try again." });
      }
    }),

    logout: publicProcedure.mutation(async ({ ctx }) => {
      await destroyStudentSession(ctx.req, ctx.res);
      return { success: true } as const;
    }),
  }),

  dashboard: router({
    summary: protectedProcedure.query(async ({ ctx }) => {
      const db = await databaseOrFail();
      const userId = ctx.user.id;
      const [profileRows, skillRows, projectRows, certificateRows, achievementRows] = await Promise.all([
        db.select().from(profiles).where(eq(profiles.userId, userId)).limit(1),
        db.select({ total: count() }).from(skills).where(eq(skills.userId, userId)),
        db.select({ total: count() }).from(projects).where(eq(projects.userId, userId)),
        db.select({ total: count() }).from(certificates).where(eq(certificates.userId, userId)),
        db.select({ total: count() }).from(achievements).where(eq(achievements.userId, userId)),
      ]);
      const profile = profileRows[0];
      const totals = [skillRows[0]?.total ?? 0, projectRows[0]?.total ?? 0, certificateRows[0]?.total ?? 0, achievementRows[0]?.total ?? 0];
      const profileFields = [ctx.user.name, ctx.user.university, ctx.user.course, profile?.bio, profile?.yearOfStudy, profile?.education, profile?.photoUrl];
      const filled = profileFields.filter(value => !!String(value ?? "").trim()).length;
      const progress = Math.round((filled / profileFields.length) * 70 + (totals[0] ? 10 : 0) + (totals[1] ? 10 : 0) + (totals[2] + totals[3] ? 10 : 0));
      return {
        user: safeUser(ctx.user),
        profile: profile ? { ...profile, userId: undefined } : null,
        counts: { skills: totals[0], projects: totals[1], certificates: totals[2], achievements: totals[3] },
        completion: Math.min(100, progress),
      };
    }),
  }),

  profile: router({
    get: protectedProcedure.query(async ({ ctx }) => {
      const db = await databaseOrFail();
      const [profile] = await db.select().from(profiles).where(eq(profiles.userId, ctx.user.id)).limit(1);
      return { ...safeUser(ctx.user), profile: profile ? { ...profile, userId: undefined } : null };
    }),
    update: protectedProcedure.input(profileInput).mutation(async ({ input, ctx }) => {
      const db = await databaseOrFail();
      try {
        await db.transaction(async tx => {
          await tx.update(users).set({ name: input.fullName, email: input.email.toLowerCase(), university: input.university, course: input.course }).where(eq(users.id, ctx.user.id));
          await tx.update(profiles).set({
            bio: input.bio,
            yearOfStudy: input.yearOfStudy,
            location: input.location,
            professionalContact: input.professionalContact,
            emailPublic: input.emailPublic,
            professionalContactPublic: input.professionalContactPublic,
            education: input.education,
            photoUrl: input.photoUrl,
          }).where(eq(profiles.userId, ctx.user.id));
        });
      } catch (error) {
        if (isDuplicateKey(error)) throw new TRPCError({ code: "CONFLICT", message: "That email is already used by another account." });
        throw error;
      }
      const [user] = await db.select().from(users).where(eq(users.id, ctx.user.id)).limit(1);
      const [profile] = await db.select().from(profiles).where(eq(profiles.userId, ctx.user.id)).limit(1);
      return { ...safeUser(user), profile: profile ? { ...profile, userId: undefined } : null };
    }),
  }),

  skills: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      const db = await databaseOrFail();
      return db.select().from(skills).where(eq(skills.userId, ctx.user.id)).orderBy(asc(skills.name));
    }),
    create: protectedProcedure.input(skillInput).mutation(async ({ input, ctx }) => {
      const db = await databaseOrFail();
      const [result] = await db.insert(skills).values({ ...input, userId: ctx.user.id });
      return { id: Number(result.insertId), ...input };
    }),
    update: protectedProcedure.input(skillInput.extend({ id: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
      const db = await databaseOrFail();
      const [existing] = await db.select().from(skills).where(and(eq(skills.id, input.id), eq(skills.userId, ctx.user.id))).limit(1);
      if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Skill not found." });
      const { id, ...values } = input;
      await db.update(skills).set(values).where(and(eq(skills.id, id), eq(skills.userId, ctx.user.id)));
      return { ...existing, ...values };
    }),
    delete: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
      const db = await databaseOrFail();
      const [existing] = await db.select({ id: skills.id }).from(skills).where(and(eq(skills.id, input.id), eq(skills.userId, ctx.user.id))).limit(1);
      if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Skill not found." });
      await db.delete(skills).where(and(eq(skills.id, input.id), eq(skills.userId, ctx.user.id)));
      return { success: true } as const;
    }),
  }),

  projects: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      const db = await databaseOrFail();
      return db.select().from(projects).where(eq(projects.userId, ctx.user.id)).orderBy(asc(projects.title));
    }),
    create: protectedProcedure.input(projectInput).mutation(async ({ input, ctx }) => {
      const db = await databaseOrFail();
      const [result] = await db.insert(projects).values({ ...input, userId: ctx.user.id });
      return { id: Number(result.insertId), ...input };
    }),
    update: protectedProcedure.input(projectInput.extend({ id: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
      const db = await databaseOrFail();
      const [existing] = await db.select().from(projects).where(and(eq(projects.id, input.id), eq(projects.userId, ctx.user.id))).limit(1);
      if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Project not found." });
      const { id, ...values } = input;
      await db.update(projects).set(values).where(and(eq(projects.id, id), eq(projects.userId, ctx.user.id)));
      return { ...existing, ...values };
    }),
    delete: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
      const db = await databaseOrFail();
      const [existing] = await db.select({ id: projects.id }).from(projects).where(and(eq(projects.id, input.id), eq(projects.userId, ctx.user.id))).limit(1);
      if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Project not found." });
      await db.delete(projects).where(and(eq(projects.id, input.id), eq(projects.userId, ctx.user.id)));
      return { success: true } as const;
    }),
  }),

  certificates: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      const db = await databaseOrFail();
      return db.select().from(certificates).where(eq(certificates.userId, ctx.user.id)).orderBy(asc(certificates.dateReceived));
    }),
    create: protectedProcedure.input(certificateInput).mutation(async ({ input, ctx }) => {
      const db = await databaseOrFail();
      const [result] = await db.insert(certificates).values({ ...input, userId: ctx.user.id });
      return { id: Number(result.insertId), ...input };
    }),
    update: protectedProcedure.input(certificateInput.extend({ id: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
      const db = await databaseOrFail();
      const [existing] = await db.select().from(certificates).where(and(eq(certificates.id, input.id), eq(certificates.userId, ctx.user.id))).limit(1);
      if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Certificate not found." });
      const { id, ...values } = input;
      await db.update(certificates).set(values).where(and(eq(certificates.id, id), eq(certificates.userId, ctx.user.id)));
      return { ...existing, ...values };
    }),
    delete: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
      const db = await databaseOrFail();
      const [existing] = await db.select({ id: certificates.id }).from(certificates).where(and(eq(certificates.id, input.id), eq(certificates.userId, ctx.user.id))).limit(1);
      if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Certificate not found." });
      await db.delete(certificates).where(and(eq(certificates.id, input.id), eq(certificates.userId, ctx.user.id)));
      return { success: true } as const;
    }),
  }),

  achievements: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      const db = await databaseOrFail();
      return db.select().from(achievements).where(eq(achievements.userId, ctx.user.id)).orderBy(asc(achievements.date));
    }),
    create: protectedProcedure.input(achievementInput).mutation(async ({ input, ctx }) => {
      const db = await databaseOrFail();
      const [result] = await db.insert(achievements).values({ ...input, userId: ctx.user.id });
      return { id: Number(result.insertId), ...input };
    }),
    update: protectedProcedure.input(achievementInput.extend({ id: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
      const db = await databaseOrFail();
      const [existing] = await db.select().from(achievements).where(and(eq(achievements.id, input.id), eq(achievements.userId, ctx.user.id))).limit(1);
      if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Achievement not found." });
      const { id, ...values } = input;
      await db.update(achievements).set(values).where(and(eq(achievements.id, id), eq(achievements.userId, ctx.user.id)));
      return { ...existing, ...values };
    }),
    delete: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ input, ctx }) => {
      const db = await databaseOrFail();
      const [existing] = await db.select({ id: achievements.id }).from(achievements).where(and(eq(achievements.id, input.id), eq(achievements.userId, ctx.user.id))).limit(1);
      if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Achievement not found." });
      await db.delete(achievements).where(and(eq(achievements.id, input.id), eq(achievements.userId, ctx.user.id)));
      return { success: true } as const;
    }),
  }),

  portfolio: router({
    preview: protectedProcedure.query(async ({ ctx }) => {
      const db = await databaseOrFail();
      return readPortfolio(db, ctx.user.id, false);
    }),
    setPublished: protectedProcedure.input(z.object({ published: z.boolean() })).mutation(async ({ input, ctx }) => {
      const db = await databaseOrFail();
      const [profile] = await db.select().from(profiles).where(eq(profiles.userId, ctx.user.id)).limit(1);
      if (!profile) throw new TRPCError({ code: "NOT_FOUND", message: "Profile not found." });
      await db.update(profiles).set({ isPublished: input.published }).where(eq(profiles.userId, ctx.user.id));
      return { published: input.published, url: `/portfolio/${profile.publicSlug}` };
    }),
    publicBySlug: publicProcedure.input(z.object({ slug: z.string().min(1).max(96) })).query(async ({ input }) => {
      const db = await databaseOrFail();
      const [profile] = await db.select().from(profiles).where(and(eq(profiles.publicSlug, input.slug), eq(profiles.isPublished, true))).limit(1);
      if (!profile) throw new TRPCError({ code: "NOT_FOUND", message: "This portfolio is not available." });
      return readPortfolio(db, profile.userId, true);
    }),
  }),

  explore: router({
    list: publicProcedure.input(z.object({ search: z.string().max(80).default("") }).optional()).query(async ({ input }) => {
      const db = await databaseOrFail();
      const search = input?.search?.trim();
      const rows = await db.select({
        slug: profiles.publicSlug,
        photoUrl: profiles.photoUrl,
        bio: profiles.bio,
        yearOfStudy: profiles.yearOfStudy,
        name: users.name,
        university: users.university,
        course: users.course,
      }).from(profiles).innerJoin(users, eq(profiles.userId, users.id))
        .where(search
          ? and(eq(profiles.isPublished, true), sql`(${users.name} like ${`%${search}%`} or ${users.university} like ${`%${search}%`} or ${users.course} like ${`%${search}%`})`)
          : eq(profiles.isPublished, true))
        .orderBy(asc(users.name)).limit(36);
      return rows;
    }),
  }),
});

async function readPortfolio(db: NonNullable<Awaited<ReturnType<typeof getDb>>>, userId: number, publicOnly: boolean) {
  const [[user], [profile], skillRows, projectRows, certificateRows, achievementRows] = await Promise.all([
    db.select().from(users).where(eq(users.id, userId)).limit(1),
    db.select().from(profiles).where(publicOnly ? and(eq(profiles.userId, userId), eq(profiles.isPublished, true)) : eq(profiles.userId, userId)).limit(1),
    db.select().from(skills).where(eq(skills.userId, userId)).orderBy(asc(skills.name)),
    db.select().from(projects).where(eq(projects.userId, userId)).orderBy(asc(projects.title)),
    db.select().from(certificates).where(eq(certificates.userId, userId)).orderBy(asc(certificates.dateReceived)),
    db.select().from(achievements).where(eq(achievements.userId, userId)).orderBy(asc(achievements.date)),
  ]);
  if (!user || !profile || (publicOnly && !profile.isPublished)) throw new TRPCError({ code: "NOT_FOUND", message: "This portfolio is not available." });
  const safeProfile = {
    slug: profile.publicSlug,
    bio: profile.bio,
    yearOfStudy: profile.yearOfStudy,
    location: profile.location,
    education: profile.education,
    photoUrl: profile.photoUrl,
    isPublished: profile.isPublished,
    email: profile.emailPublic ? user.email : null,
    professionalContact: profile.professionalContactPublic ? profile.professionalContact : null,
  };
  const hideOwner = <T extends { userId: number }>(records: T[]) => records.map(({ userId: _userId, ...record }) => record);
  return {
    user: { name: user.name ?? "Student", university: user.university ?? "", course: user.course ?? "" },
    profile: safeProfile,
    skills: hideOwner(skillRows),
    projects: hideOwner(projectRows),
    certificates: hideOwner(certificateRows),
    achievements: hideOwner(achievementRows),
  };
}

export type AppRouter = typeof appRouter;
