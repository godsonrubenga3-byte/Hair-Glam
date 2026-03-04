import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("hairdressing.db");

// Initialize Database
try {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE,
      password TEXT,
      name TEXT
    );

    CREATE TABLE IF NOT EXISTS stylists (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      bio TEXT,
      image TEXT,
      location TEXT
    );

    CREATE TABLE IF NOT EXISTS hairstyles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      description TEXT,
      price REAL,
      image TEXT
    );

    CREATE TABLE IF NOT EXISTS appointments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      stylist_id INTEGER,
      date TEXT,
      time_slot TEXT,
      FOREIGN KEY(user_id) REFERENCES users(id),
      FOREIGN KEY(stylist_id) REFERENCES stylists(id)
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      rating INTEGER,
      comment TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );
  `);
} catch (e) {
  console.error("Error initializing tables:", e);
}

try {
  db.exec("ALTER TABLE stylists ADD COLUMN location TEXT;");
} catch (e) {
  // Column likely exists
}

// Seed Data if empty
const stylistCount = db.prepare("SELECT COUNT(*) as count FROM stylists").get() as { count: number };
if (stylistCount.count === 0) {
  db.prepare("INSERT INTO stylists (name, bio, image, location) VALUES (?, ?, ?, ?)").run(
    "Elena Vance",
    "Master of color and precision cuts with 10 years of experience.",
    "https://images.unsplash.com/photo-1580618672591-eb180b1a973f?auto=format&fit=crop&q=80&w=400",
    "Green Valley"
  );
  db.prepare("INSERT INTO stylists (name, bio, image, location) VALUES (?, ?, ?, ?)").run(
    "Marcus Thorne",
    "Expert in modern styling and textured hair. Known for creative transformations.",
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400",
    "Lawgate"
  );
}

const hairstyleCount = db.prepare("SELECT COUNT(*) as count FROM hairstyles").get() as { count: number };
if (hairstyleCount.count === 0) {
  const styles = [
    { name: "Classic Bob", description: "A timeless, elegant cut that frames the face.", price: 65, image: "https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?auto=format&fit=crop&q=80&w=400" },
    { name: "Balayage", description: "Hand-painted highlights for a natural, sun-kissed look.", price: 150, image: "https://images.unsplash.com/photo-1519699047748-de8e457a634e?auto=format&fit=crop&q=80&w=400" },
    { name: "Pixie Cut", description: "Bold and chic short hairstyle for a modern edge.", price: 55, image: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&q=80&w=400" },
    { name: "Beach Waves", description: "Relaxed, voluminous waves perfect for any occasion.", price: 45, image: "https://images.unsplash.com/photo-1492106087820-71f1a00d2b11?auto=format&fit=crop&q=80&w=400" },
  ];
  const insertStyle = db.prepare("INSERT INTO hairstyles (name, description, price, image) VALUES (?, ?, ?, ?)");
  styles.forEach(s => insertStyle.run(s.name, s.description, s.price, s.image));
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // Auth
  app.post("/api/signup", (req, res) => {
    const { email, password, name } = req.body;
    try {
      const result = db.prepare("INSERT INTO users (email, password, name) VALUES (?, ?, ?)").run(email, password, name);
      res.json({ id: result.lastInsertRowid, email, name });
    } catch (e) {
      res.status(400).json({ error: "Email already exists" });
    }
  });

  app.post("/api/login", (req, res) => {
    const { email, password } = req.body;
    const user = db.prepare("SELECT * FROM users WHERE email = ? AND password = ?").get(email, password) as any;
    if (user) {
      res.json({ id: user.id, email: user.email, name: user.name });
    } else {
      res.status(401).json({ error: "Invalid credentials" });
    }
  });

  // Hairstyles
  app.get("/api/hairstyles", (req, res) => {
    const styles = db.prepare("SELECT * FROM hairstyles").all();
    res.json(styles);
  });

  // Stylists
  app.get("/api/stylists", (req, res) => {
    const stylists = db.prepare("SELECT * FROM stylists").all();
    res.json(stylists);
  });

  // Appointments
  app.get("/api/appointments/available", (req, res) => {
    const { date, stylist_id } = req.query;
    const booked = db.prepare("SELECT time_slot FROM appointments WHERE date = ? AND stylist_id = ?").all(date, stylist_id) as { time_slot: string }[];
    const bookedSlots = booked.map(b => b.time_slot);
    
    const allSlots = ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"];
    const available = allSlots.filter(slot => !bookedSlots.includes(slot));
    res.json(available);
  });

  app.post("/api/appointments", (req, res) => {
    const { user_id, stylist_id, date, time_slot } = req.body;
    if (!user_id) return res.status(401).json({ error: "Unauthorized" });
    
    // Check if slot is still free
    const existing = db.prepare("SELECT id FROM appointments WHERE date = ? AND stylist_id = ? AND time_slot = ?").get(date, stylist_id, time_slot);
    if (existing) return res.status(400).json({ error: "Slot already booked" });

    db.prepare("INSERT INTO appointments (user_id, stylist_id, date, time_slot) VALUES (?, ?, ?, ?)").run(user_id, stylist_id, date, time_slot);
    res.json({ success: true });
  });

  app.get("/api/my-appointments", (req, res) => {
    const userId = req.headers["user-id"];
    if (!userId) return res.status(401).json({ error: "Unauthorized" });
    const appointments = db.prepare(`
      SELECT a.*, s.name as stylist_name 
      FROM appointments a 
      JOIN stylists s ON a.stylist_id = s.id 
      WHERE a.user_id = ?
      ORDER BY a.date DESC, a.time_slot DESC
    `).all(userId);
    res.json(appointments);
  });

  // Reviews
  app.get("/api/reviews", (req, res) => {
    const reviews = db.prepare(`
      SELECT r.*, u.name as user_name 
      FROM reviews r 
      JOIN users u ON r.user_id = u.id 
      ORDER BY r.created_at DESC
    `).all();
    res.json(reviews);
  });

  app.post("/api/reviews", (req, res) => {
    const { user_id, rating, comment } = req.body;
    if (!user_id) return res.status(401).json({ error: "Unauthorized" });
    db.prepare("INSERT INTO reviews (user_id, rating, comment) VALUES (?, ?, ?)").run(user_id, rating, comment);
    res.json({ success: true });
  });

  // --- Vite Middleware ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  // Global Error Handler
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error(err.stack);
    res.status(500).json({ error: "Internal Server Error" });
  });

  const PORT = 3000;
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
