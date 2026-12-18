CREATE TABLE IF NOT EXISTS mk_pos_role_permissions (
    role_id BIGINT UNSIGNED NOT NULL,
    permission_id BIGINT UNSIGNED NOT NULL,
    PRIMARY KEY (role_id, permission_id),
    CONSTRAINT fk_mk_pos_role_permissions_role FOREIGN KEY (role_id) REFERENCES mk_pos_roles(id) ON DELETE CASCADE ON UPDATE RESTRICT,
    CONSTRAINT fk_mk_pos_role_permissions_permission FOREIGN KEY (permission_id) REFERENCES mk_pos_permissions(id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
