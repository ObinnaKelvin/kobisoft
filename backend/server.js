require("dotenv").config();

const express = require("express");
const cors = require("cors");
const nodemailer = require("nodemailer");

const app = express();
const PORT = parseInt(process.env.PORT || "5000", 10);

app.set("trust proxy", 1);

const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      const corsError = new Error("Not allowed by CORS");
      corsError.status = 403;
      return callback(corsError);
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));

// Lightweight in-memory rate limiter for contact submissions (5 requests / 15 min per IP)
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 5;
const rateLimitStore = new Map();

function checkRateLimit(req, res, next) {
  const clientIp = req.ip || req.socket?.remoteAddress || "unknown";
  const now = Date.now();
  const entry = rateLimitStore.get(clientIp);

  if (rateLimitStore.size > 1000) {
    for (const [ip, record] of rateLimitStore.entries()) {
      if (now - record.windowStart > RATE_LIMIT_WINDOW_MS) {
        rateLimitStore.delete(ip);
      }
    }
  }

  if (!entry || now - entry.windowStart > RATE_LIMIT_WINDOW_MS) {
    rateLimitStore.set(clientIp, { count: 1, windowStart: now });
    return next();
  }

  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
    return res.status(429).json({
      error: "Too many messages sent. Please wait a few minutes and try again.",
    });
  }

  entry.count += 1;
  return next();
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeHeaderValue(value) {
  return String(value).replace(/[\r\n]+/g, " ").trim();
}

function parseCopyRecipients(rawValue) {
  if (!rawValue || typeof rawValue !== "string") {
    return [];
  }
  return rawValue
    .split(",")
    .map((entry) => sanitizeHeaderValue(entry))
    .filter((entry) => entry.length > 0 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(entry));
}

function validateContactPayload(body) {
  if (!body || typeof body !== "object") {
    return { errors: { form: "Invalid request payload." } };
  }

  const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
  const brandName = typeof body.brandName === "string" ? body.brandName.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  const location = typeof body.location === "string" ? body.location.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const agreeToPrivacy = body.agreeToPrivacy === true;

  const errors = {};

  if (!fullName) {
    errors.fullName = "Full Name is required.";
  } else if (fullName.length < 2 || fullName.length > 100 || !/^[a-zA-Z\s'.-]+$/.test(fullName)) {
    errors.fullName = "Please enter a valid Full Name.";
  }

  if (!brandName) {
    errors.brandName = "Brand Name is required.";
  } else if (brandName.length < 2 || brandName.length > 120) {
    errors.brandName = "Brand Name must be between 2 and 120 characters.";
  }

  if (!email) {
    errors.email = "Email is required.";
  } else if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    errors.email = "Please enter a valid email address.";
  }

  if (!phone) {
    errors.phone = "Phone Number is required.";
  } else if (!/^[+\d\s().-]+$/.test(phone)) {
    errors.phone = "Phone Number contains invalid characters.";
  } else {
    const digitsOnly = phone.replace(/\D/g, "");
    if (digitsOnly.length < 7 || digitsOnly.length > 15) {
      errors.phone = "Please enter a valid Phone Number (7 to 15 digits).";
    }
  }

  if (!location) {
    errors.location = "Location is required.";
  } else if (location.length < 3 || location.length > 200) {
    errors.location = "Location must be between 3 and 200 characters.";
  }

  if (!message) {
    errors.message = "Message is required.";
  } else if (message.length < 10 || message.length > 5000) {
    errors.message = "Message must be between 10 and 5000 characters.";
  }

  if (!agreeToPrivacy) {
    errors.agreeToPrivacy = "You must agree to the Privacy Policy to continue.";
  }

  return {
    errors,
    data: { fullName, brandName, email, phone, location, message, agreeToPrivacy },
  };
}

const SMTP_CONNECTION_TIMEOUT_MS = 10000;
const SMTP_GREETING_TIMEOUT_MS = 10000;
const SMTP_SOCKET_TIMEOUT_MS = 15000;

function createMailTransporter() {
  const host = process.env.SMTP_HOST;
  const parsedPort = parseInt(process.env.SMTP_PORT || "587", 10);
  const port = Number.isFinite(parsedPort) ? parsedPort : 587;
  const secure = process.env.SMTP_SECURE === "true" || port === 465;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure,
    connectionTimeout: SMTP_CONNECTION_TIMEOUT_MS,
    greetingTimeout: SMTP_GREETING_TIMEOUT_MS,
    socketTimeout: SMTP_SOCKET_TIMEOUT_MS,
    auth: {
      user,
      pass,
    },
  });
}

function isEmailServiceConfigured() {
  if (process.env.RESEND_API_KEY && (process.env.CONTACT_TO_EMAIL || process.env.SMTP_USER)) {
    return true;
  }
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

async function sendEmail({ fromEmail, toEmail, ccEmails, replyTo, subject, text, html }) {
  const resendApiKey = (process.env.RESEND_API_KEY || "").trim();

  if (resendApiKey) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: `Kobisoft Digitals Website <${fromEmail}>`,
        to: [toEmail],
        ...(ccEmails.length > 0 ? { cc: ccEmails } : {}),
        reply_to: replyTo,
        subject,
        text,
        html,
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const err = new Error(errorData.message || `Resend API error (${response.status})`);
      err.code = "RESEND_API_ERROR";
      throw err;
    }
    return;
  }

  const transporter = createMailTransporter();
  if (!transporter) {
    const err = new Error("Email transport not configured");
    err.code = "EMAIL_NOT_CONFIGURED";
    throw err;
  }

  await transporter.sendMail({
    from: `"Kobisoft Digitals Website" <${fromEmail}>`,
    to: toEmail,
    ...(ccEmails.length > 0 ? { cc: ccEmails } : {}),
    replyTo,
    subject,
    text,
    html,
  });
}

function formatMailErrorMessage(err, fallbackMessage) {
  const code = err?.code || "";
  const msg = String(err?.message || "");
  if (code === "ETIMEDOUT" || code === "ECONNECTION" || /timeout/i.test(msg)) {
    return "SMTP connection timed out. Note: Render Free tier blocks outbound SMTP ports (465/587)—set RESEND_API_KEY (HTTPS) or upgrade your Render instance to send via SMTP.";
  }
  if (code === "EAUTH") {
    return "SMTP authentication failed. Please verify SMTP_USER and SMTP_PASS in your backend environment variables.";
  }
  return fallbackMessage;
}

app.get("/", (_req, res) => {
  res.status(200).json({
    service: "Kobisoft Digitals API",
    status: "ok",
  });
});

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    environment: process.env.NODE_ENV || "development",
    timestamp: new Date().toISOString(),
  });
});

app.post("/api/contact", checkRateLimit, async (req, res) => {
  const { errors, data } = validateContactPayload(req.body);

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({
      error: "Please fix the highlighted fields and try again.",
      errors,
    });
  }

  if (!isEmailServiceConfigured()) {
    return res.status(503).json({
      error: "Email service is not configured yet. Please set SMTP credentials or RESEND_API_KEY in your backend environment variables.",
    });
  }

  const fromEmail = sanitizeHeaderValue(
    process.env.CONTACT_FROM_EMAIL || process.env.SMTP_USER || "onboarding@resend.dev"
  );
  const toEmail = sanitizeHeaderValue(process.env.CONTACT_TO_EMAIL || process.env.SMTP_USER);
  const ccEmails = parseCopyRecipients(process.env.CONTACT_CC_EMAIL);
  const safeSubjectName = sanitizeHeaderValue(data.fullName);
  const safeSubjectBrand = sanitizeHeaderValue(data.brandName);
  const safeReplyTo = sanitizeHeaderValue(data.email);

  const plainTextBody = [
    "New Contact Us Inquiry - Kobisoft Digitals",
    "------------------------------------------",
    `Full Name: ${data.fullName}`,
    `Brand Name: ${data.brandName}`,
    `Email: ${data.email}`,
    `Phone Number: ${data.phone}`,
    `Location: ${data.location}`,
    "",
    "Message:",
    data.message,
  ].join("\n");

  const htmlBody = `
    <div style="font-family: Arial, sans-serif; color: #1E1E1E; line-height: 1.6; max-width: 600px;">
      <h2 style="color: #B11A3D; margin-bottom: 16px;">New Contact Us Inquiry</h2>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
        <tr>
          <td style="padding: 8px 0; font-weight: bold; width: 140px;">Full Name:</td>
          <td style="padding: 8px 0;">${escapeHtml(data.fullName)}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; font-weight: bold;">Brand Name:</td>
          <td style="padding: 8px 0;">${escapeHtml(data.brandName)}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; font-weight: bold;">Email:</td>
          <td style="padding: 8px 0;">${escapeHtml(data.email)}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; font-weight: bold;">Phone Number:</td>
          <td style="padding: 8px 0;">${escapeHtml(data.phone)}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; font-weight: bold;">Location:</td>
          <td style="padding: 8px 0;">${escapeHtml(data.location)}</td>
        </tr>
      </table>
      <div style="padding: 16px; background-color: #f5f5f5; border-left: 4px solid #B11A3D; white-space: pre-wrap;">
        ${escapeHtml(data.message)}
      </div>
    </div>
  `;

  try {
    await sendEmail({
      fromEmail,
      toEmail,
      ccEmails,
      replyTo: safeReplyTo,
      subject: `New Contact Inquiry from ${safeSubjectName} (${safeSubjectBrand})`,
      text: plainTextBody,
      html: htmlBody,
    });

    return res.status(200).json({
      success: true,
      message: "Thank you for reaching out! Your message has been sent successfully.",
    });
  } catch (err) {
    console.error("Failed to send contact email:", err.code || "", err.message);
    return res.status(502).json({
      error: formatMailErrorMessage(
        err,
        "We could not send your message right now. Please try again later."
      ),
    });
  }
});

const ALLOWED_BRAND_TYPES = new Set([
  "Product-based",
  "Service-based",
  "E-commerce/Online Store",
  "Restaurant/Food & Beverage",
  "Event or Hospitality",
  "Fashion or Beauty",
  "Banking or Finance",
  "Tech/Saas",
  "Health & Wellness",
  "Creative/Media",
  "Education/Training",
  "Real Estate/Property",
  "NGO/Non-profit",
  "other",
]);

const ALLOWED_SERVICE_TYPES = new Set([
  "Branding & Identity",
  "Creative Design",
  "Digital Market",
  "Social Media Management",
  "Video & Motion Design",
  "Website Design & Development",
  "App Design & Development",
]);

const ALLOWED_BUDGET_RANGES = new Set([
  "$1,000 - $10,000",
  "$10,000 - $50,000",
  "$50,000 - $100,000",
  "not_sure",
]);

const ALLOWED_DURATIONS = new Set([
  "1 week",
  "2 weeks",
  "4 weeks",
  "3 months+",
]);

function validateStartHerePayload(body) {
  if (!body || typeof body !== "object") {
    return { errors: { form: "Invalid request payload." } };
  }

  const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
  const position = typeof body.position === "string" ? body.position.trim() : "";
  const brandName = typeof body.brandName === "string" ? body.brandName.trim() : "";
  const brandType = typeof body.brandType === "string" ? body.brandType.trim() : "";
  const services = typeof body.services === "string" ? body.services.trim() : "";
  const socialOrWebsite =
    typeof body.socialOrWebsite === "string" ? body.socialOrWebsite.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  const location = typeof body.location === "string" ? body.location.trim() : "";
  const serviceType = typeof body.serviceType === "string" ? body.serviceType.trim() : "";
  const budgetRange = typeof body.budgetRange === "string" ? body.budgetRange.trim() : "";
  const duration = typeof body.duration === "string" ? body.duration.trim() : "";
  const details = typeof body.details === "string" ? body.details.trim() : "";
  const agreeToPrivacy = body.agreeToPrivacy === true;

  const errors = {};

  if (!fullName) {
    errors.fullName = "Full Name is required.";
  } else if (fullName.length < 2 || fullName.length > 100 || !/^[a-zA-Z\s'.-]+$/.test(fullName)) {
    errors.fullName = "Please enter a valid Full Name.";
  }

  if (!position) {
    errors.position = "Your Position is required.";
  } else if (position.length < 2 || position.length > 100) {
    errors.position = "Position must be between 2 and 100 characters.";
  }

  if (!brandName) {
    errors.brandName = "Brand Name is required.";
  } else if (brandName.length < 2 || brandName.length > 120) {
    errors.brandName = "Brand Name must be between 2 and 120 characters.";
  }

  if (!brandType) {
    errors.brandType = "Please select a Brand Type.";
  } else if (!ALLOWED_BRAND_TYPES.has(brandType)) {
    errors.brandType = "Please select a valid Brand Type.";
  }

  if (!services) {
    errors.services = "Your Services is required.";
  } else if (services.length < 3 || services.length > 250) {
    errors.services = "Please describe your services (3 to 250 characters).";
  }

  if (!socialOrWebsite) {
    errors.socialOrWebsite = "Social Media handle or Website link is required.";
  } else if (socialOrWebsite.length > 300) {
    errors.socialOrWebsite = "Social Media handle or Website link is too long.";
  } else {
    const isHandle = /^@[a-zA-Z0-9._-]{2,}$/.test(socialOrWebsite);
    const isUrlOrDomain = /^(https?:\/\/)?([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(\/\S*)?$/.test(
      socialOrWebsite
    );
    if (!isHandle && !isUrlOrDomain) {
      errors.socialOrWebsite =
        "Please enter a valid social handle (e.g. @yourbrand) or website URL (e.g. https://yourbrand.com).";
    }
  }

  if (!email) {
    errors.email = "Email is required.";
  } else if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    errors.email = "Please enter a valid email address.";
  }

  if (!phone) {
    errors.phone = "Phone Number is required.";
  } else if (!/^[+\d\s().-]+$/.test(phone)) {
    errors.phone = "Phone Number contains invalid characters.";
  } else {
    const digitsOnly = phone.replace(/\D/g, "");
    if (digitsOnly.length < 7 || digitsOnly.length > 15) {
      errors.phone = "Please enter a valid Phone Number (7 to 15 digits).";
    }
  }

  if (!location) {
    errors.location = "Location is required.";
  } else if (location.length < 3 || location.length > 200) {
    errors.location = "Location must be between 3 and 200 characters.";
  }

  if (!serviceType) {
    errors.serviceType = "Please select a Project/Service Type.";
  } else if (!ALLOWED_SERVICE_TYPES.has(serviceType)) {
    errors.serviceType = "Please select a valid Project/Service Type.";
  }

  if (!budgetRange) {
    errors.budgetRange = "Please select a Budget Range.";
  } else if (!ALLOWED_BUDGET_RANGES.has(budgetRange)) {
    errors.budgetRange = "Please select a valid Budget Range.";
  }

  if (!duration) {
    errors.duration = "Please select a Duration.";
  } else if (!ALLOWED_DURATIONS.has(duration)) {
    errors.duration = "Please select a valid Duration.";
  }

  if (!details) {
    errors.details = "Please tell us more about your project.";
  } else if (details.length < 10 || details.length > 5000) {
    errors.details = "Project details must be between 10 and 5000 characters.";
  }

  if (!agreeToPrivacy) {
    errors.agreeToPrivacy = "You must agree to the Privacy Policy to continue.";
  }

  return {
    errors,
    data: {
      fullName,
      position,
      brandName,
      brandType,
      services,
      socialOrWebsite,
      email,
      phone,
      location,
      serviceType,
      budgetRange,
      duration,
      details,
      agreeToPrivacy,
    },
  };
}

app.post("/api/start-here", checkRateLimit, async (req, res) => {
  const { errors, data } = validateStartHerePayload(req.body);

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({
      error: "Please fix the highlighted fields and try again.",
      errors,
    });
  }

  if (!isEmailServiceConfigured()) {
    return res.status(503).json({
      error: "Email service is not configured yet. Please set SMTP credentials or RESEND_API_KEY in your backend environment variables.",
    });
  }

  const fromEmail = sanitizeHeaderValue(
    process.env.CONTACT_FROM_EMAIL || process.env.SMTP_USER || "onboarding@resend.dev"
  );
  const toEmail = sanitizeHeaderValue(process.env.CONTACT_TO_EMAIL || process.env.SMTP_USER);
  const ccEmails = parseCopyRecipients(process.env.CONTACT_CC_EMAIL);
  const safeSubjectName = sanitizeHeaderValue(data.fullName);
  const safeSubjectBrand = sanitizeHeaderValue(data.brandName);
  const safeSubjectService = sanitizeHeaderValue(data.serviceType);
  const safeReplyTo = sanitizeHeaderValue(data.email);

  const brandTypeLabel = data.brandType === "other" ? "Other" : data.brandType;
  const budgetRangeLabel =
    data.budgetRange === "not_sure" ? "Not sure, let's talk first" : data.budgetRange;

  const plainTextBody = [
    "New Project Inquiry (Start Here) - Kobisoft Digitals",
    "----------------------------------------------------",
    `Full Name: ${data.fullName}`,
    `Position: ${data.position}`,
    `Brand Name: ${data.brandName}`,
    `Brand Type: ${brandTypeLabel}`,
    `Your Services: ${data.services}`,
    `Social Media / Website: ${data.socialOrWebsite}`,
    `Email: ${data.email}`,
    `Phone Number: ${data.phone}`,
    `Location: ${data.location}`,
    `Project/Service Type: ${data.serviceType}`,
    `Budget Range: ${budgetRangeLabel}`,
    `Duration: ${data.duration}`,
    "",
    "Project Details:",
    data.details,
  ].join("\n");

  const htmlRows = [
    ["Full Name", data.fullName],
    ["Position", data.position],
    ["Brand Name", data.brandName],
    ["Brand Type", brandTypeLabel],
    ["Your Services", data.services],
    ["Social Media / Website", data.socialOrWebsite],
    ["Email", data.email],
    ["Phone Number", data.phone],
    ["Location", data.location],
    ["Project/Service Type", data.serviceType],
    ["Budget Range", budgetRangeLabel],
    ["Duration", data.duration],
  ]
    .map(
      ([label, value]) => `
        <tr>
          <td style="padding: 8px 0; font-weight: bold; width: 180px; vertical-align: top;">${escapeHtml(label)}:</td>
          <td style="padding: 8px 0;">${escapeHtml(value)}</td>
        </tr>`
    )
    .join("");

  const htmlBody = `
    <div style="font-family: Arial, sans-serif; color: #1E1E1E; line-height: 1.6; max-width: 640px;">
      <h2 style="color: #B11A3D; margin-bottom: 16px;">New Project Inquiry (Start Here)</h2>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
        ${htmlRows}
      </table>
      <h3 style="color: #1E1E1E; margin-bottom: 8px;">Project Details</h3>
      <div style="padding: 16px; background-color: #f5f5f5; border-left: 4px solid #B11A3D; white-space: pre-wrap;">
        ${escapeHtml(data.details)}
      </div>
    </div>
  `;

  try {
    await sendEmail({
      fromEmail,
      toEmail,
      ccEmails,
      replyTo: safeReplyTo,
      subject: `New Project Brief from ${safeSubjectName} (${safeSubjectBrand}) - ${safeSubjectService}`,
      text: plainTextBody,
      html: htmlBody,
    });

    return res.status(200).json({
      success: true,
      message: "Thank you! Your project brief has been sent successfully.",
    });
  } catch (err) {
    console.error("Failed to send start-here email:", err.code || "", err.message);
    return res.status(502).json({
      error: formatMailErrorMessage(
        err,
        "We could not send your project brief right now. Please try again later."
      ),
    });
  }
});

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// Global error handler
app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  res.status(status).json({
    error: process.env.NODE_ENV === "production" ? "Internal server error" : err.message,
  });
});

// Keep-awake scheduler for continuously running Node.js hosts (Render, Railway, VPS, etc.)
const DEFAULT_KEEP_AWAKE_URL = "https://kobisoft-backend.onrender.com";
const DEFAULT_KEEP_AWAKE_INTERVAL_MS = 10 * 60 * 1000; // 10 minutes
const MIN_KEEP_AWAKE_INTERVAL_MS = 60 * 1000; // 1 minute safety floor
const KEEP_AWAKE_TIMEOUT_MS = 10 * 1000;

function resolveKeepAwakeUrl(customUrl) {
  const configured = (customUrl || process.env.KEEP_AWAKE_URL || "").trim();
  const rawUrl = configured || DEFAULT_KEEP_AWAKE_URL;

  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      console.warn("KEEP_AWAKE_URL must use http:// or https://; keep-awake disabled.");
      return null;
    }
    return parsed.toString();
  } catch {
    console.warn("Invalid KEEP_AWAKE_URL configuration; keep-awake disabled.");
    return null;
  }
}

function keepServerAwake(options = {}) {
  const targetUrl = resolveKeepAwakeUrl(options.url);
  if (!targetUrl) {
    return { stop: () => {} };
  }

  const parsedInterval = parseInt(
    String(options.intervalMs ?? process.env.KEEP_AWAKE_INTERVAL_MS ?? DEFAULT_KEEP_AWAKE_INTERVAL_MS),
    10
  );
  const intervalMs =
    Number.isFinite(parsedInterval) && parsedInterval >= MIN_KEEP_AWAKE_INTERVAL_MS
      ? parsedInterval
      : DEFAULT_KEEP_AWAKE_INTERVAL_MS;

  let isPinging = false;

  const ping = async () => {
    if (isPinging) return;
    isPinging = true;
    try {
      const response = await fetch(targetUrl, {
        method: "GET",
        signal: AbortSignal.timeout(KEEP_AWAKE_TIMEOUT_MS),
      });
      if (!response.ok) {
        console.warn(`Keep-awake ping returned status ${response.status} from ${targetUrl}`);
      }
    } catch (err) {
      console.warn(`Keep-awake ping failed for ${targetUrl}:`, err.message);
    } finally {
      isPinging = false;
    }
  };

  const timer = setInterval(ping, intervalMs);
  if (typeof timer.unref === "function") {
    timer.unref();
  }

  console.log(`Keep-awake active: pinging ${targetUrl} every ${Math.round(intervalMs / 1000)}s`);

  return {
    targetUrl,
    intervalMs,
    ping,
    stop: () => clearInterval(timer),
  };
}

// Start local server only when executed directly; Vercel imports the exported app
if (require.main === module) {
  process.on("unhandledRejection", (reason) => {
    console.error("Unhandled promise rejection:", reason);
  });

  process.on("uncaughtException", (err) => {
    console.error("Uncaught exception:", err);
  });

  const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`Backend server listening on http://0.0.0.0:${PORT}`);
  });

  const keepAwakeController = keepServerAwake();

  const shutdown = (signal) => {
    console.log(`Received ${signal}, shutting down gracefully...`);
    keepAwakeController.stop();
    server.close(() => process.exit(0));
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

app.keepServerAwake = keepServerAwake;

module.exports = app;
