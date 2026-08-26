const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error connecting to SQLite database:', err.message);
    } else {
        console.log('Connected to MediBuddy SQLite database at:', dbPath);
    }
});

// Helper for Promises with SQLite
function runQuery(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.run(sql, params, function (err) {
            if (err) reject(err);
            else resolve(this);
        });
    });
}

function getQuery(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.get(sql, params, (err, row) => {
            if (err) reject(err);
            else resolve(row);
        });
    });
}

function allQuery(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.all(sql, params, (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
        });
    });
}

// Initialize Tables & Seed Default Data
async function initDatabase() {
    try {
        // 1. Users Table
        await runQuery(`
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                profile_img TEXT,
                join_date TEXT,
                phone TEXT,
                dob TEXT,
                address TEXT
            )
        `);

        // 2. Health Info Table
        await runQuery(`
            CREATE TABLE IF NOT EXISTS health_info (
                user_id INTEGER PRIMARY KEY,
                blood_type TEXT DEFAULT 'AB+',
                height INTEGER DEFAULT 175,
                weight INTEGER DEFAULT 72,
                allergies TEXT DEFAULT '',
                conditions TEXT DEFAULT '',
                medications TEXT DEFAULT '',
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        // 3. Emergency Contacts Table
        await runQuery(`
            CREATE TABLE IF NOT EXISTS emergency_contacts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                name TEXT NOT NULL,
                relationship TEXT NOT NULL,
                phone TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        // 4. Doctors Database Table
        await runQuery(`
            CREATE TABLE IF NOT EXISTS doctors (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                specialty TEXT NOT NULL,
                rating TEXT NOT NULL,
                fee REAL NOT NULL,
                image TEXT NOT NULL,
                exp TEXT NOT NULL
            )
        `);

        // 5. Appointments Table
        await runQuery(`
            CREATE TABLE IF NOT EXISTS appointments (
                id TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL,
                type TEXT NOT NULL,
                specialist TEXT NOT NULL,
                doctor_name TEXT NOT NULL,
                doctor_img TEXT,
                fee REAL,
                date TEXT NOT NULL,
                time TEXT NOT NULL,
                reason TEXT,
                status TEXT DEFAULT 'Scheduled',
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        // 6. Pharmacy Inventory Table
        await runQuery(`
            CREATE TABLE IF NOT EXISTS pharmacy_inventory (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                pharmacy TEXT NOT NULL,
                price REAL NOT NULL,
                stock TEXT NOT NULL,
                distance TEXT NOT NULL
            )
        `);

        // 7. Medicine Orders Table
        await runQuery(`
            CREATE TABLE IF NOT EXISTS medicine_orders (
                id TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL,
                medicine_name TEXT NOT NULL,
                quantity INTEGER NOT NULL,
                total_price REAL NOT NULL,
                delivery_address TEXT NOT NULL,
                payment_method TEXT NOT NULL,
                status TEXT DEFAULT 'En-Route',
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        // 8. Medical Vault Documents Table
        await runQuery(`
            CREATE TABLE IF NOT EXISTS medical_documents (
                id TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL,
                file_name TEXT NOT NULL,
                original_name TEXT NOT NULL,
                mime_type TEXT,
                file_path TEXT NOT NULL,
                category TEXT DEFAULT 'Medical Document',
                type TEXT DEFAULT 'pdf',
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        // Seed Default Doctors if empty
        const docCount = await getQuery(`SELECT COUNT(*) as count FROM doctors`);
        if (docCount.count === 0) {
            const doctors = [
                ['doc_1', 'Dr. Sarah Jenkins', 'General Physician', '4.9 ⭐', 30, 'https://images.unsplash.com/photo-1594824813566-88855ce78c43?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&q=80', '12 Years Exp'],
                ['doc_2', 'Dr. Robert Chen', 'Cardiologist', '4.95 ⭐', 65, 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&q=80', '18 Years Exp'],
                ['doc_3', 'Dr. Anita Sharma', 'Neurologist', '4.88 ⭐', 70, 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&q=80', '15 Years Exp'],
                ['doc_4', 'Dr. Michael Vance', 'Dermatologist', '4.82 ⭐', 45, 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&q=80', '9 Years Exp'],
                ['doc_5', 'Dr. Emily Watson', 'Pediatrician', '4.91 ⭐', 40, 'https://images.unsplash.com/photo-1582750433449-648ed127bb54?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&q=80', '14 Years Exp'],
                ['doc_6', 'Dr. David Miller', 'Pulmonologist', '4.85 ⭐', 60, 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?ixlib=rb-4.0.3&auto=format&fit=crop&w=200&q=80', '16 Years Exp']
            ];
            for (const doc of doctors) {
                await runQuery(`INSERT INTO doctors (id, name, specialty, rating, fee, image, exp) VALUES (?, ?, ?, ?, ?, ?, ?)`, doc);
            }
            console.log('Seeded default board doctors into SQLite database.');
        }

        // Seed Default Pharmacy Inventory if empty
        const medCount = await getQuery(`SELECT COUNT(*) as count FROM pharmacy_inventory`);
        if (medCount.count === 0) {
            const meds = [
                ['med_1', 'Paracetamol 650mg Extra', 'Apollo Pharmacy Central', 4.50, 'In Stock', '0.8 km away'],
                ['med_2', 'Amoxicillin 500mg Capsules', 'HealthPlus Chemist', 12.00, 'In Stock', '1.2 km away'],
                ['med_3', 'Ibuprofen 400mg Tablets', 'MediCare Pharmacy', 6.20, 'In Stock', '1.5 km away'],
                ['med_4', 'Omeprazole 20mg Acid Relief', 'Apollo Pharmacy Central', 8.90, 'In Stock', '0.8 km away'],
                ['med_5', 'Cetirizine 10mg Allergy Relief', 'Wellness Pharmacy', 5.00, 'In Stock', '2.1 km away'],
                ['med_6', 'Multivitamin & Zinc Syrup', 'HealthPlus Chemist', 15.50, 'In Stock', '1.2 km away']
            ];
            for (const med of meds) {
                await runQuery(`INSERT INTO pharmacy_inventory (id, name, pharmacy, price, stock, distance) VALUES (?, ?, ?, ?, ?, ?)`, med);
            }
            console.log('Seeded default pharmacy inventory into SQLite database.');
        }

    } catch (error) {
        console.error('Error initializing database tables:', error);
    }
}

initDatabase();

module.exports = {
    db,
    runQuery,
    getQuery,
    allQuery
};
