package migrations

import (
	"strings"
	"testing"
)

func TestIdentityOutletMigrationsDeclareFoundationConstraints(t *testing.T) {
	items, err := List()
	if err != nil {
		t.Fatal(err)
	}
	joined := ""
	for _, item := range items[1:] {
		sql := strings.ToLower(item.SQL)
		if !strings.Contains(sql, "create table if not exists") {
			t.Errorf("%s is not a table migration", item.Name)
		}
		if strings.Contains(strings.TrimSuffix(strings.TrimSpace(sql), ";"), ";") {
			t.Errorf("%s contains multiple statements", item.Name)
		}
		joined += sql
	}
	for _, required := range []string{"outlet_id bigint unsigned not null", "primary key (user_id, role_id)", "primary key (role_id, permission_id)", "unique key uq_mk_pos_users_username", "foreign key (outlet_id) references mk_pos_outlets"} {
		if !strings.Contains(joined, required) {
			t.Errorf("missing constraint %s", required)
		}
	}
}
