package session

import (
	"net/http/httptest"
	"testing"
	"time"
)

func TestMemoryStoreCreatesExpiresAndDeletesOpaqueSessions(t *testing.T) {
	store, err := NewMemoryStore(time.Minute)
	if err != nil {
		t.Fatal(err)
	}
	id, err := store.Create("usr-1")
	if err != nil || id == "" {
		t.Fatalf("create: %q %v", id, err)
	}
	if got, err := store.UserID(id); err != nil || got != "usr-1" {
		t.Fatalf("lookup: %q %v", got, err)
	}
	if len(id) < 32 {
		t.Fatalf("session identifier is too short: %d", len(id))
	}
	store.Delete(id)
	if _, err := store.UserID(id); err != ErrSessionNotFound {
		t.Fatalf("expected deleted session rejection, got %v", err)
	}
}

func TestMemoryStoreRejectsMissingCookieAndExpiredSession(t *testing.T) {
	store, _ := NewMemoryStore(time.Minute)
	request := httptest.NewRequest("GET", "/", nil)
	if _, err := store.Source(request).UserID(request.Context()); err != ErrSessionNotFound {
		t.Fatalf("missing cookie: %v", err)
	}
	store.ttl = -time.Second
	id, _ := store.Create("usr-1")
	if _, err := store.UserID(id); err != ErrSessionExpired {
		t.Fatalf("expired session: %v", err)
	}
}
