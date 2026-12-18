CREATE TABLE IF NOT EXISTS mk_pos_user_roles (
    user_id BIGINT UNSIGNED NOT NULL,
    role_id BIGINT UNSIGNED NOT NULL,
    PRIMARY KEY (user_id, role_id),
    CONSTRAINT fk_mk_pos_user_roles_user FOREIGN KEY (user_id) REFERENCES mk_pos_users(id) ON DELETE CASCADE ON UPDATE RESTRICT,
    CONSTRAINT fk_mk_pos_user_roles_role FOREIGN KEY (role_id) REFERENCES mk_pos_roles(id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
