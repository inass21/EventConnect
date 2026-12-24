
const { pool } = require('../../../config/db');

// Rechercher les événements
async function search(filters = {}) {
    const {
        q,
        category,
        city,
        date,
        page = 1,
        limit = 10
    } = filters;

    const conditions = ["status = 'PUBLISHED'"];
    const values = [];

    if (q) {
        values.push(`%${q}%`);
        conditions.push(
            `(title ILIKE $${values.length} OR city ILIKE $${values.length})`
        );
    }

    if (category) {
        values.push(category);
        conditions.push(`category = $${values.length}`);
    }

    if (city) {
        values.push(city);
        conditions.push(`city ILIKE $${values.length}`);
    }

    if (date) {
        values.push(date);
        conditions.push(`event_date::date = $${values.length}::date`);
    }

    const where = conditions.join(' AND ');

    // Nombre total des événements
    const countResult = await pool.query(
        `SELECT COUNT(*) FROM events WHERE ${where}`,
        values
    );

    const total = Number(countResult.rows[0].count);

    // Pagination
    const currentPage = Math.max(1, Number(page) || 1);
    const pageLimit = Math.min(50, Math.max(1, Number(limit) || 10));
    const offset = (currentPage - 1) * pageLimit;

    values.push(pageLimit);
    values.push(offset);

    const result = await pool.query(
        `SELECT *
         FROM events
         WHERE ${where}
         ORDER BY event_date ASC
         LIMIT $${values.length - 1}
         OFFSET $${values.length}`,
        values
    );

    return {
        items: result.rows,
        total,
        page: currentPage,
        limit: pageLimit
    };
}

// Rechercher un événement par ID
async function findById(id) {
    const result = await pool.query(
        'SELECT * FROM events WHERE id = $1',
        [id]
    );

    return result.rows[0] || null;
}

// Ajouter un événement
async function create(event) {
    const {
        organizerId,
        title,
        category,
        city,
        eventDate,
        price,
        capacity
    } = event;

    const result = await pool.query(
        `INSERT INTO events
        (organizer_id, title, category, city, event_date, price, capacity)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING *`,
        [organizerId, title, category, city, eventDate, price, capacity]
    );

    return result.rows[0];
}

// Modifier un événement
async function update(id, event) {
    const {
        title,
        category,
        city,
        eventDate,
        price,
        capacity
    } = event;

    const result = await pool.query(
        `UPDATE events
         SET title = $1,
             category = $2,
             city = $3,
             event_date = $4,
             price = $5,
             capacity = $6,
             updated_at = NOW()
         WHERE id = $7
         RETURNING *`,
        [title, category, city, eventDate, price, capacity, id]
    );

    return result.rows[0] || null;
}

// Modifier le statut d'un événement
async function setStatus(id, status) {
    const result = await pool.query(
        `UPDATE events
         SET status = $1,
             updated_at = NOW()
         WHERE id = $2
         RETURNING *`,
        [status, id]
    );

    return result.rows[0] || null;
}

// Afficher les événements d'un organisateur
async function listByOrganizer(organizerId) {
    const result = await pool.query(
        `SELECT *
         FROM events
         WHERE organizer_id = $1
         ORDER BY created_at DESC`,
        [organizerId]
    );

    return result.rows;
}

module.exports = {
    search,
    findById,
    create,
    update,
    setStatus,
    listByOrganizer
};
