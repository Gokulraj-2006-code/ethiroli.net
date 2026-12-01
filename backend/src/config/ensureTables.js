import pool from './database.js';

export const ensureEssentialTables = async () => {
  try {
    // 1. contact_messages
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS contact_messages (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        phone VARCHAR(50) DEFAULT NULL,
        subject VARCHAR(255) DEFAULT 'Website Inquiry',
        message TEXT DEFAULT NULL,
        source VARCHAR(100) DEFAULT 'WEBSITE',
        is_read TINYINT(1) DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_email (email),
        INDEX idx_created_at (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 2. career_applications
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS career_applications (
        id INT AUTO_INCREMENT PRIMARY KEY,
        full_name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        phone VARCHAR(50) DEFAULT NULL,
        role VARCHAR(255) DEFAULT 'General Application',
        portfolio_url VARCHAR(500) DEFAULT NULL,
        experience_level VARCHAR(100) DEFAULT 'Entry',
        message TEXT DEFAULT NULL,
        status VARCHAR(50) DEFAULT 'NEW',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_email (email),
        INDEX idx_role (role),
        INDEX idx_created_at (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 2b. HR deactivation approval workflow.
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS deactivation_requests (
        id CHAR(36) NOT NULL PRIMARY KEY,
        user_id CHAR(36) NOT NULL,
        requested_by CHAR(36) DEFAULT NULL,
        reason TEXT NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
        review_note TEXT DEFAULT NULL,
        reviewed_by CHAR(36) DEFAULT NULL,
        reviewed_at DATETIME DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_user_status (user_id, status),
        INDEX idx_status_created (status, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 3. candidates
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS candidates (
        id CHAR(36) PRIMARY KEY,
        job_id CHAR(36) DEFAULT NULL,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        phone VARCHAR(255) DEFAULT NULL,
        resume_url VARCHAR(500) DEFAULT NULL,
        source VARCHAR(50) DEFAULT 'WEBSITE',
        status ENUM('NEW', 'CONTACTED', 'SCREENING', 'INTERVIEWING', 'OFFER', 'HIRED', 'REJECTED') DEFAULT 'NEW',
        notes TEXT DEFAULT NULL,
        indeed_candidate_id VARCHAR(255) DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_job_id (job_id),
        INDEX idx_status (status),
        INDEX idx_email (email)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 4. contact_inquiries
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS contact_inquiries (
        inquiry_id CHAR(36) PRIMARY KEY,
        first_name VARCHAR(100) NOT NULL,
        last_name VARCHAR(100) NOT NULL,
        email VARCHAR(255) NOT NULL,
        phone VARCHAR(50) DEFAULT NULL,
        subject VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        inquiry_source ENUM('WEBSITE','REFERRAL','SOCIAL_MEDIA','WALK_IN','PHONE','OTHER') DEFAULT 'WEBSITE',
        is_read BOOLEAN DEFAULT FALSE,
        is_resolved BOOLEAN DEFAULT FALSE,
        resolved_at DATETIME DEFAULT NULL,
        notes TEXT DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        is_deleted BOOLEAN DEFAULT FALSE,
        deleted_at DATETIME DEFAULT NULL,
        INDEX idx_email (email),
        INDEX idx_is_read (is_read),
        INDEX idx_is_resolved (is_resolved),
        INDEX idx_created_at (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 4b. Older databases predate the contact workflow. The public form now
    //     writes these columns, so add them on startup rather than relying on
    //     a manually-run migration. Mirrors 024_contact_workflow.sql.
    for (const ddl of [
      `ALTER TABLE contact_inquiries ADD COLUMN IF NOT EXISTS category VARCHAR(80) NOT NULL DEFAULT 'General'`,
      `ALTER TABLE contact_inquiries ADD COLUMN IF NOT EXISTS status ENUM('NEW','IN_PROGRESS','AWAITING_RESPONSE','MEETING_REQUESTED','RESOLVED','CLOSED') NOT NULL DEFAULT 'NEW'`,
      `ALTER TABLE contact_inquiries ADD COLUMN IF NOT EXISTS meeting_preference DATETIME NULL`,
      `ALTER TABLE contact_inquiries ADD COLUMN IF NOT EXISTS assigned_to CHAR(36) NULL`,
      `ALTER TABLE contact_inquiries ADD COLUMN IF NOT EXISTS legacy_message_id INT NULL`
    ]) {
      try {
        await pool.execute(ddl);
      } catch (colErr) {
        try {
          await pool.execute(ddl.replace('ADD COLUMN IF NOT EXISTS', 'ADD COLUMN'));
        } catch (_) {}
      }
    }

    // 5. Ensure avatar_url column on users table
    try {
      await pool.execute(`
        ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url MEDIUMTEXT DEFAULT NULL;
      `);
    } catch (colErr) {
      try {
        await pool.execute(`ALTER TABLE users MODIFY COLUMN avatar_url MEDIUMTEXT DEFAULT NULL;`);
      } catch (_) {}
    }

    // Ensure status column on interns table
    try {
      const [internStatusCol] = await pool.query(`
        SELECT COLUMN_NAME FROM information_schema.COLUMNS 
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'interns' AND COLUMN_NAME = 'status'
      `);
      if (internStatusCol.length === 0) {
        await pool.query("ALTER TABLE interns ADD COLUMN status VARCHAR(50) DEFAULT 'ACTIVE'");
      }
    } catch (_) {}

    // Allow employee_documents.employee_id to be NULL so INTERN users (who live in `interns`, not `employees`) can upload personal documents scoped by uploaded_by.
    try {
      await pool.query('ALTER TABLE employee_documents MODIFY COLUMN employee_id CHAR(36) NULL');
    } catch (_) {}

    // 6. In-app notification inbox.
    //    pushNotificationService.js and projectNotificationService.js both
    //    INSERT here, but no schema file ever declared the table, so every
    //    push/in-app notification was silently dropped. Created here so the
    //    existing push service starts working too.
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS push_notifications (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id CHAR(36) NOT NULL,
        title VARCHAR(255) NOT NULL,
        body TEXT,
        data JSON DEFAULT NULL,
        is_read TINYINT(1) DEFAULT 0,
        read_at DATETIME DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_pn_user (user_id),
        INDEX idx_pn_user_unread (user_id, is_read),
        INDEX idx_pn_created (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 6b. Bell-notification inbox used by /v1/bell-notifications and the HR
    //     Messages page. Like push_notifications above, it was referenced by
    //     controllers but never declared in the shipped schema. Contact
    //     enquiries write here in addition to the Activity Feed.
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS notifications (
        id CHAR(36) PRIMARY KEY,
        recipient_user_id CHAR(36) NOT NULL,
        type VARCHAR(100) NOT NULL,
        title VARCHAR(255) NOT NULL,
        message TEXT,
        related_entity_type VARCHAR(100) DEFAULT NULL,
        related_entity_id CHAR(36) DEFAULT NULL,
        is_read TINYINT(1) NOT NULL DEFAULT 0,
        read_at DATETIME DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_notifications_recipient (recipient_user_id, is_read, created_at),
        INDEX idx_notifications_entity (related_entity_type, related_entity_id),
        CONSTRAINT fk_notifications_recipient FOREIGN KEY (recipient_user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 7. Project ownership columns on student_projects.
    //    The PM portal stores its projects in this table, so the person
    //    responsible for delivering a project lives here alongside it.
    for (const ddl of [
      `ALTER TABLE student_projects ADD COLUMN IF NOT EXISTS manager_id CHAR(36) DEFAULT NULL`,
      `ALTER TABLE student_projects ADD COLUMN IF NOT EXISTS assigned_user_ids JSON DEFAULT NULL`,
      `ALTER TABLE student_projects ADD COLUMN IF NOT EXISTS priority VARCHAR(20) DEFAULT 'MEDIUM'`,
      `ALTER TABLE student_projects ADD COLUMN IF NOT EXISTS due_date DATE DEFAULT NULL`,
      `ALTER TABLE student_projects ADD COLUMN IF NOT EXISTS status VARCHAR(30) DEFAULT 'ACTIVE'`
    ]) {
      try {
        await pool.execute(ddl);
      } catch (colErr) {
        // Older MySQL without ADD COLUMN IF NOT EXISTS: probe and add if absent.
        try {
          await pool.execute(ddl.replace('ADD COLUMN IF NOT EXISTS', 'ADD COLUMN'));
        } catch (_) {}
      }
    }

    try {
      await pool.execute('CREATE INDEX idx_projects_manager ON student_projects (manager_id)');
    } catch (_) {}

    // 8. Intern-head flag on users.
    //    Session.findByToken selects u.is_intern_head, and requireInternHead.js
    //    reads req.user.is_intern_head. No schema file ever added the column, so
    //    the SELECT raised "Unknown column 'u.is_intern_head'", which surfaced as
    //    a 401 "Authentication required" on EVERY authenticated request - the
    //    activity feed and /auth/me included. Added here so the existing
    //    intern-head guard works.
    for (const ddl of [
      `ALTER TABLE users ADD COLUMN IF NOT EXISTS is_intern_head TINYINT(1) NOT NULL DEFAULT 0`
    ]) {
      try {
        await pool.execute(ddl);
      } catch (colErr) {
        // Older MySQL without ADD COLUMN IF NOT EXISTS: probe and add if absent.
        try {
          await pool.execute(ddl.replace('ADD COLUMN IF NOT EXISTS', 'ADD COLUMN'));
        } catch (_) {}
      }
    }

    // 9. Ensure attendance status enum includes LEAVE
    try {
      await pool.execute(`
        ALTER TABLE attendance MODIFY COLUMN status ENUM('PRESENT','ABSENT','HALF_DAY','LEAVE') NOT NULL DEFAULT 'PRESENT'
      `);
    } catch (_) {}

    // 10. Ensure leaves table exists
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS leaves (
        id CHAR(36) PRIMARY KEY,
        user_id CHAR(36) NOT NULL,
        leave_type ENUM('CASUAL','SICK','EARNED') NOT NULL,
        start_date DATE NOT NULL,
        end_date DATE NOT NULL,
        reason TEXT,
        status ENUM('PENDING','APPROVED','REJECTED','CANCELLED') DEFAULT 'PENDING',
        approved_by CHAR(36) DEFAULT NULL,
        approval_chain_step INT DEFAULT 1,
        review_note TEXT DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_user_id (user_id),
        INDEX idx_status (status),
        INDEX idx_dates (start_date, end_date)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 11. Ensure leave_balances table exists
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS leave_balances (
        id CHAR(36) PRIMARY KEY,
        user_id CHAR(36) NOT NULL,
        leave_type ENUM('CASUAL','SICK','EARNED') NOT NULL,
        total_credited INT NOT NULL DEFAULT 12,
        consumed INT NOT NULL DEFAULT 0,
        balance INT GENERATED ALWAYS AS (total_credited - consumed) STORED,
        financial_year VARCHAR(10) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uq_user_leave_year (user_id, leave_type, financial_year),
        INDEX idx_user_year (user_id, financial_year)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 12. Ensure category and status columns exist on contact_messages
    for (const ddl of [
      `ALTER TABLE contact_messages ADD COLUMN IF NOT EXISTS category VARCHAR(100) DEFAULT 'General'`,
      `ALTER TABLE contact_messages ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'NEW'`
    ]) {
      try {
        await pool.execute(ddl);
      } catch (colErr) {
        try {
          await pool.execute(ddl.replace('ADD COLUMN IF NOT EXISTS', 'ADD COLUMN'));
        } catch (_) {}
      }
    }

    // 13. Ensure hr_requests table exists
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS hr_requests (
        id VARCHAR(50) PRIMARY KEY,
        requester_id CHAR(36) DEFAULT NULL,
        requester_name VARCHAR(255) NOT NULL,
        role VARCHAR(50) DEFAULT 'EMPLOYEE',
        request_type VARCHAR(100) NOT NULL,
        priority VARCHAR(50) DEFAULT 'MEDIUM',
        details TEXT DEFAULT NULL,
        status VARCHAR(50) DEFAULT 'PENDING',
        remarks TEXT DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_req_status (status),
        INDEX idx_req_type (request_type)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 14. Ensure hr_issued_documents table exists (mirrors 026_hr_issued_documents.sql)
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS hr_issued_documents (
        id CHAR(36) PRIMARY KEY,
        recipient_user_id CHAR(36) NOT NULL,
        recipient_role ENUM('EMPLOYEE','INTERN') NOT NULL,
        title VARCHAR(255) NOT NULL,
        document_type ENUM('OFFER_LETTER','APPOINTMENT_LETTER','INTERNSHIP_CERTIFICATE','EMPLOYMENT_CERTIFICATE','EXPERIENCE_LETTER','OTHER') NOT NULL,
        original_filename VARCHAR(255) NOT NULL,
        storage_key VARCHAR(100) NOT NULL UNIQUE,
        file_size_bytes BIGINT UNSIGNED NOT NULL,
        uploaded_by CHAR(36) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_hr_docs_recipient FOREIGN KEY (recipient_user_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_hr_docs_uploader FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE RESTRICT,
        INDEX idx_hr_docs_recipient (recipient_user_id, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 15. Ensure task feature & submission evidence columns (mirrors 030_task_feature_and_evidence.sql)
    for (const ddl of [
      `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS feature_id VARCHAR(64) NULL DEFAULT NULL`,
      `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS feature_name VARCHAR(255) NULL DEFAULT NULL`,
      `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS expected_deliverables TEXT NULL DEFAULT NULL`,
      `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS submission_evidence JSON NULL DEFAULT NULL`
    ]) {
      try {
        await pool.execute(ddl);
      } catch (colErr) {
        try {
          await pool.execute(ddl.replace('ADD COLUMN IF NOT EXISTS', 'ADD COLUMN'));
        } catch (_) {}
      }
    }
    try {
      await pool.execute('CREATE INDEX idx_tasks_feature_id ON tasks (feature_id)');
    } catch (_) {}

    console.log('Essential tables (contact_messages, career_applications, deactivation_requests, candidates, contact_inquiries, contact workflow columns, users.avatar_url, users.is_intern_head, push_notifications, notifications, student_projects ownership, attendance.status LEAVE, leaves, leave_balances, hr_requests, hr_issued_documents, tasks feature/evidence) verified/created.');

  } catch (err) {
    console.warn('Warning checking essential tables on startup:', err.message);
  }
};
