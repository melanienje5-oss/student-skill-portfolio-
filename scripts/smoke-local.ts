import assert from "node:assert/strict";
import { createTRPCProxyClient, httpBatchLink } from "@trpc/client";
import mysql from "mysql2/promise";
import { randomUUID } from "node:crypto";
import { rm } from "node:fs/promises";
import superjson from "superjson";
import type { AppRouter } from "../server/routers";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("Set DATABASE_URL to a dedicated local test database.");
const parsedDatabaseUrl = new URL(databaseUrl);
if (!new Set(["localhost", "127.0.0.1", "::1"]).has(parsedDatabaseUrl.hostname)) {
  throw new Error("Refusing to run cleanup-capable end-to-end tests unless DATABASE_URL points to localhost.");
}
const baseUrl = (process.env.E2E_URL || "http://127.0.0.1:3001").replace(/\/$/, "");
const password = "LocalE2E-Password-123!";
const email = `student-${randomUUID()}@example.test`;
const peerEmail = `peer-${randomUUID()}@example.test`;
const keepTestAccount = process.env.KEEP_TEST_ACCOUNT === "1";
let cookie = "";
let peerCookie = "";

const fetchWithSession: typeof fetch = async (input, init) => {
  const headers = new Headers(init?.headers);
  if (cookie) headers.set("cookie", cookie);
  const response = await fetch(input, { ...init, headers });
  const setCookie = response.headers.get("set-cookie");
  if (setCookie) {
    if (/max-age=0|max-age=-\d+/i.test(setCookie)) cookie = "";
    else cookie = setCookie.split(";")[0] ?? "";
  }
  return response;
};

const client = createTRPCProxyClient<AppRouter>({
  links: [httpBatchLink({ url: `${baseUrl}/api/trpc`, transformer: superjson, fetch: fetchWithSession })],
});
const fetchWithPeerSession: typeof fetch = async (input, init) => {
  const headers = new Headers(init?.headers);
  if (peerCookie) headers.set("cookie", peerCookie);
  const response = await fetch(input, { ...init, headers });
  const setCookie = response.headers.get("set-cookie");
  if (setCookie) {
    if (/max-age=0|max-age=-\d+/i.test(setCookie)) peerCookie = "";
    else peerCookie = setCookie.split(";")[0] ?? "";
  }
  return response;
};
const peer = createTRPCProxyClient<AppRouter>({
  links: [httpBatchLink({ url: `${baseUrl}/api/trpc`, transformer: superjson, fetch: fetchWithPeerSession })],
});
const anonymous = createTRPCProxyClient<AppRouter>({
  links: [httpBatchLink({ url: `${baseUrl}/api/trpc`, transformer: superjson })],
});

async function expectFailure(label: string, action: () => Promise<unknown>, message: RegExp) {
  try {
    await action();
  } catch (error) {
    assert.match(error instanceof Error ? error.message : String(error), message, `${label} returned a different error`);
    console.log(`PASS ${label}`);
    return;
  }
  throw new Error(`${label} unexpectedly succeeded`);
}

async function main() {
  const health = await fetch(`${baseUrl}/api/health`);
  assert.equal(health.status, 200, "Development server must be healthy before local smoke tests");
  console.log("PASS local server health");

  const registration = { fullName: "Sample Student", email, password, confirmPassword: password, university: "Example University", course: "Software Development" };
  await expectFailure("server-side password confirmation validation", () => client.auth.register.mutate({ ...registration, confirmPassword: "mismatched-password" }), /Passwords do not match/i);
  const created = await client.auth.register.mutate(registration);
  assert.equal(created.success, true);
  assert.ok(created.user.id > 0);
  console.log("PASS student registration and secure session creation");

  await expectFailure("duplicate-email registration", () => client.auth.register.mutate(registration), /already exists/i);
  await expectFailure("invalid credential login", () => client.auth.login.mutate({ email, password: "Wrong-Password-123!" }), /incorrect/i);
  assert.equal((await client.auth.me.query())?.email, email);
  console.log("PASS authenticated session survives fresh API requests");

  const initialProfile = await client.profile.get.query();
  assert.equal(initialProfile.university, registration.university);
  const profile = await client.profile.update.mutate({
    fullName: "Sample Student Updated", email, university: "Example University", course: "Software Development",
    bio: "A student learning, building and improving one project at a time.", yearOfStudy: "Year 2", location: "Test City",
    professionalContact: "https://example.test/student", emailPublic: false, professionalContactPublic: false,
    education: "BSc Software Development", photoUrl: "",
  });
  assert.equal(profile.name, "Sample Student Updated");
  assert.equal((await client.profile.get.query()).profile?.yearOfStudy, "Year 2");
  console.log("PASS profile add/edit and database persistence");

  const pixelPng = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/7h8AAAAASUVORK5CYII=";
  const upload = await client.uploads.upload.mutate({ purpose: "project", mimeType: "image/png", dataBase64: pixelPng });
  assert.match(upload.url, /^\/uploads\/students\//);
  const storedImage = await fetch(`${baseUrl}${upload.url}`);
  assert.equal(storedImage.status, 200);
  const profileUpload = await client.uploads.upload.mutate({ purpose: "profile", mimeType: "image/png", dataBase64: pixelPng });
  assert.equal((await fetch(`${baseUrl}${profileUpload.url}`)).status, 200, "Uploaded profile images must persist and be served locally");
  const certificatePdf = Buffer.from("%PDF-1.4\n%%EOF").toString("base64");
  const certificateUpload = await client.uploads.upload.mutate({ purpose: "certificate", mimeType: "application/pdf", dataBase64: certificatePdf });
  assert.equal((await fetch(`${baseUrl}${certificateUpload.url}`)).status, 200, "Uploaded PDF certificate documents must persist and be served locally");
  await expectFailure("unsupported upload MIME rejection", () => client.uploads.upload.mutate({ purpose: "project", mimeType: "text/plain", dataBase64: Buffer.from("not an image").toString("base64") }), /allowed file types/i);
  const oversizedImage = Buffer.alloc(3 * 1024 * 1024 + 1).toString("base64");
  await expectFailure("oversized image rejection", () => client.uploads.upload.mutate({ purpose: "profile", mimeType: "image/png", dataBase64: oversizedImage }), /size must be below 3 MB/i);
  await expectFailure("invalid uploaded file-signature rejection", () => client.uploads.upload.mutate({ purpose: "project", mimeType: "image/png", dataBase64: Buffer.from("not a PNG").toString("base64") }), /contents do not match/i);
  console.log("PASS validated allowed image/PDF uploads and rejected unsupported MIME, oversize and bad signatures");

  const skill = await client.skills.create.mutate({ name: "TypeScript", category: "Technical Skills", description: "Typed application development", proficiency: "Developing" });
  await client.skills.update.mutate({ id: skill.id, name: "TypeScript & React", category: "Technical Skills", description: "Building typed web applications", proficiency: "Confident" });
  assert.equal((await client.skills.list.query()).find(item => item.id === skill.id)?.name, "TypeScript & React");
  const secondSkill = await client.skills.create.mutate({ name: "Collaboration", category: "Communication Skills", description: "Working in a team", proficiency: "Developing" });
  await peer.auth.register.mutate({ fullName: "Another Student", email: peerEmail, password, confirmPassword: password, university: "Other University", course: "Computer Science" });
  assert.equal((await peer.skills.list.query()).length, 0, "A second student must not see the owner's skills");
  await expectFailure("cross-student skill update denied", () => peer.skills.update.mutate({ id: secondSkill.id, name: "Changed by another student", category: "Technical Skills", description: "No access", proficiency: "" }), /not found/i);
  await expectFailure("cross-student skill delete denied", () => peer.skills.delete.mutate({ id: secondSkill.id }), /not found/i);
  await client.skills.delete.mutate({ id: secondSkill.id });
  assert.equal((await client.skills.list.query()).length, 1);
  console.log("PASS skill add/edit/delete");

  const project = await client.projects.create.mutate({ title: "Campus Wayfinding", description: "A student-designed campus navigation concept.", technologies: "React, Figma", contribution: "Research and interface design", imageUrl: upload.url, projectUrl: "https://example.test/project", completedAt: "2026-06-10" });
  await client.projects.update.mutate({ id: project.id, title: "Campus Wayfinding App", description: "A more accessible student navigation concept.", technologies: "React, Figma, TypeScript", contribution: "Research, prototyping and front-end work", imageUrl: upload.url, projectUrl: "https://example.test/project", completedAt: "2026-06-10" });
  assert.equal((await client.projects.list.query()).find(item => item.id === project.id)?.title, "Campus Wayfinding App");
  const secondProject = await client.projects.create.mutate({ title: "Study Planner", description: "A simple student planning experiment.", technologies: "React", contribution: "Prototype", imageUrl: "", projectUrl: "", completedAt: "" });
  await client.projects.delete.mutate({ id: secondProject.id });
  assert.equal((await peer.projects.list.query()).length, 0, "A second student must not see the owner's projects");
  await expectFailure("cross-student project delete denied", () => peer.projects.delete.mutate({ id: project.id }), /not found/i);
  await peer.auth.logout.mutate();
  peerCookie = "";
  assert.equal((await client.projects.list.query()).length, 1);
  console.log("PASS project add/edit/delete");

  await expectFailure("unsafe project URL rejection", () => client.projects.create.mutate({ title: "Unsafe link", description: "A link with an unsafe scheme.", technologies: "", contribution: "", imageUrl: "", projectUrl: "javascript:alert(1)", completedAt: "" }), /HTTP or HTTPS/i);

  const certificate = await client.certificates.create.mutate({ title: "Web Accessibility Basics", organization: "Example Learning", dateReceived: "2026-05-14", description: "Accessible interface design", documentUrl: certificateUpload.url });
  await client.certificates.update.mutate({ id: certificate.id, title: "Web Accessibility Foundations", organization: "Example Learning", dateReceived: "2026-05-14", description: "Updated certificate description", documentUrl: certificateUpload.url });
  assert.equal((await client.certificates.list.query()).length, 1);
  const secondCertificate = await client.certificates.create.mutate({ title: "Intro to Design Systems", organization: "Example Learning", dateReceived: "2026-04-21", description: "Second test certificate", documentUrl: "" });
  await client.certificates.delete.mutate({ id: secondCertificate.id });
  const achievement = await client.achievements.create.mutate({ title: "Campus Design Showcase", description: "Presented a student project to the design community.", date: "2026-05-12", organization: "Example University" });
  await client.achievements.update.mutate({ id: achievement.id, title: "Campus Design Showcase 2026", description: "Presented and discussed an accessibility-led campus project.", date: "2026-05-12", organization: "Example University" });
  assert.equal((await client.achievements.list.query()).length, 1);
  const secondAchievement = await client.achievements.create.mutate({ title: "Peer Mentor", description: "Second test achievement", date: "2026-04-07", organization: "Example University" });
  await client.achievements.delete.mutate({ id: secondAchievement.id });
  console.log("PASS certificate and achievement add/edit/delete");

  const summary = await client.dashboard.summary.query();
  assert.equal(summary.counts.skills, 1);
  assert.equal(summary.counts.projects, 1);
  assert.ok(summary.completion >= 0 && summary.completion <= 100);
  const preview = await client.portfolio.preview.query();
  assert.equal(preview.profile.email, null, "Private email must stay hidden in the student preview");
  assert.equal(preview.profile.professionalContact, null, "Private professional contact must stay hidden in the student preview");
  const slug = preview.profile.slug;
  await expectFailure("unpublished portfolio access denial", () => anonymous.portfolio.publicBySlug.query({ slug }), /not available/i);
  const published = await client.portfolio.setPublished.mutate({ published: true });
  assert.equal(published.url, `/portfolio/${slug}`, "The returned share link must be stable and unique");
  const publicPortfolio = await anonymous.portfolio.publicBySlug.query({ slug });
  assert.equal(publicPortfolio.user.name, "Sample Student Updated");
  assert.equal(publicPortfolio.profile.email, null);
  assert.equal(publicPortfolio.projects.length, 1);
  assert.equal(publicPortfolio.certificates[0]?.title, "Web Accessibility Foundations");
  assert.equal(publicPortfolio.achievements[0]?.title, "Campus Design Showcase 2026");
  assert.ok((await anonymous.explore.list.query({ search: "Sample Student" })).some(item => item.slug === slug));
  await client.profile.update.mutate({
    fullName: "Sample Student Updated", email, university: "Example University", course: "Software Development",
    bio: "A student learning, building and improving one project at a time.", yearOfStudy: "Year 2", location: "Test City",
    professionalContact: "https://example.test/student", emailPublic: true, professionalContactPublic: true,
    education: "BSc Software Development", photoUrl: "",
  });
  const publicWithContact = await anonymous.portfolio.publicBySlug.query({ slug });
  assert.equal(publicWithContact.profile.email, email);
  assert.equal(publicWithContact.profile.professionalContact, "https://example.test/student");
  await client.profile.update.mutate({
    fullName: "Sample Student Updated", email, university: "Example University", course: "Software Development",
    bio: "A student learning, building and improving one project at a time.", yearOfStudy: "Year 2", location: "Test City",
    professionalContact: "https://example.test/student", emailPublic: false, professionalContactPublic: false,
    education: "BSc Software Development", photoUrl: "",
  });
  assert.equal((await client.portfolio.preview.query()).projects.length, 1);
  await client.portfolio.setPublished.mutate({ published: false });
  await expectFailure("unpublished portfolio access denial after unpublish", () => anonymous.portfolio.publicBySlug.query({ slug }), /not available/i);
  console.log("PASS private preview, public publishing, share URL, discovery and unpublishing");

  await client.auth.logout.mutate();
  cookie = "";
  assert.equal(await client.auth.me.query(), null);
  await client.auth.login.mutate({ email, password });
  assert.equal((await client.auth.me.query())?.email, email);
  assert.equal((await client.skills.list.query()).length, 1);
  assert.equal((await client.projects.list.query()).length, 1);
  console.log("PASS logout, valid login, and records persist after a new authenticated session");
  console.log(`LOCAL TEST ACCOUNT ${email} | password ${password}`);
}

await main().finally(async () => {
  if (keepTestAccount) {
    console.log("KEEP_TEST_ACCOUNT=1: leaving the local-only account and its local test files for visual capture.");
    return;
  }
  const database = mysql.createPool(databaseUrl);
  try {
    const [rows] = await database.execute<mysql.RowDataPacket[]>("SELECT id FROM users WHERE email IN (?, ?) LIMIT 2", [email, peerEmail]);
    const userIds = rows.map(row => row.id as number);
    await database.execute("DELETE FROM users WHERE email IN (?, ?)", [email, peerEmail]);
    await Promise.all(userIds.map(userId => rm(`uploads/students/${userId}`, { recursive: true, force: true })));
    console.log("LOCAL TEST CLEANUP: removed only the two synthetic local accounts and their temporary uploads.");
  } finally {
    await database.end();
  }
});
