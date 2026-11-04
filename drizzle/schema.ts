import {
  boolean,
  index,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

/** Student login accounts. Passwords are stored only as scrypt hashes; OAuth starter
 * fields remain so existing platform account records are not discarded. */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }).unique(),
  passwordHash: varchar("passwordHash", { length: 255 }),
  university: varchar("university", { length: 255 }),
  course: varchar("course", { length: 255 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const sessions = mysqlTable(
  "student_sessions",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
    tokenHash: varchar("tokenHash", { length: 64 }).notNull().unique(),
    expiresAt: timestamp("expiresAt").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("student_sessions_user_idx").on(table.userId)],
);

export const profiles = mysqlTable(
  "student_profiles",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull().unique().references(() => users.id, { onDelete: "cascade" }),
    publicSlug: varchar("publicSlug", { length: 96 }).notNull().unique(),
    bio: text("bio"),
    yearOfStudy: varchar("yearOfStudy", { length: 80 }),
    location: varchar("location", { length: 180 }),
    professionalContact: varchar("professionalContact", { length: 320 }),
    emailPublic: boolean("emailPublic").default(false).notNull(),
    professionalContactPublic: boolean("professionalContactPublic").default(false).notNull(),
    education: text("education"),
    photoUrl: text("photoUrl"),
    isPublished: boolean("isPublished").default(false).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("student_profiles_published_idx").on(table.isPublished)],
);

export const skills = mysqlTable(
  "student_skills",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 160 }).notNull(),
    category: mysqlEnum("category", [
      "Technical Skills",
      "Communication Skills",
      "Leadership Skills",
      "Problem-solving Skills",
      "Creative Skills",
      "Other Skills",
    ]).notNull(),
    description: text("description"),
    proficiency: varchar("proficiency", { length: 48 }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("student_skills_user_idx").on(table.userId)],
);

export const projects = mysqlTable(
  "student_projects",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 180 }).notNull(),
    description: text("description").notNull(),
    technologies: text("technologies"),
    contribution: text("contribution"),
    imageUrl: text("imageUrl"),
    projectUrl: varchar("projectUrl", { length: 2048 }),
    completedAt: varchar("completedAt", { length: 10 }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("student_projects_user_idx").on(table.userId)],
);

export const certificates = mysqlTable(
  "student_certificates",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 180 }).notNull(),
    organization: varchar("organization", { length: 180 }).notNull(),
    dateReceived: varchar("dateReceived", { length: 10 }).notNull(),
    description: text("description"),
    documentUrl: text("documentUrl"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("student_certificates_user_idx").on(table.userId)],
);

export const achievements = mysqlTable(
  "student_achievements",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 180 }).notNull(),
    description: text("description").notNull(),
    date: varchar("date", { length: 10 }).notNull(),
    organization: varchar("organization", { length: 180 }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("student_achievements_user_idx").on(table.userId)],
);

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type StudentProfile = typeof profiles.$inferSelect;
export type Skill = typeof skills.$inferSelect;
export type Project = typeof projects.$inferSelect;
export type Certificate = typeof certificates.$inferSelect;
export type Achievement = typeof achievements.$inferSelect;
