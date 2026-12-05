package session

import (
	"context"
	"crypto/rand"
	"encoding/base64"
	"errors"
	"net/http"
	"sync"
	"time"
)

const CookieName = "mkpos_session"

var (
	ErrSessionExpired = errors.New("session expired")
)

type SessionStore interface {
	Create(userID string) (string, error)
	UserID(sessionID string) (string, error)
	Delete(sessionID string)
	Source(*http.Request) TrustedSessionSource
}

type sessionRecord struct {
	userID    string
	expiresAt time.Time
}

type MemoryStore struct {
	mu       sync.RWMutex
	sessions map[string]sessionRecord
	ttl      time.Duration
	now      func() time.Time
}

func NewMemoryStore(ttl time.Duration) (*MemoryStore, error) {
	if ttl <= 0 {
		return nil, errors.New("session ttl must be positive")
	}
	return &MemoryStore{sessions: make(map[string]sessionRecord), ttl: ttl, now: time.Now}, nil
}

func (s *MemoryStore) Create(userID string) (string, error) {
	if userID == "" {
		return "", errors.New("session user id is required")
	}
	b := make([]byte, 32)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	id := base64.RawURLEncoding.EncodeToString(b)
	s.mu.Lock()
	s.sessions[id] = sessionRecord{userID: userID, expiresAt: s.now().Add(s.ttl)}
	s.mu.Unlock()
	return id, nil
}

func (s *MemoryStore) UserID(sessionID string) (string, error) {
	if sessionID == "" {
		return "", ErrSessionNotFound
	}
	s.mu.RLock()
	record, ok := s.sessions[sessionID]
	s.mu.RUnlock()
	if !ok {
		return "", ErrSessionNotFound
	}
	if !s.now().Before(record.expiresAt) {
		s.Delete(sessionID)
		return "", ErrSessionExpired
	}
	return record.userID, nil
}

func (s *MemoryStore) Delete(sessionID string) {
	s.mu.Lock()
	delete(s.sessions, sessionID)
	s.mu.Unlock()
}

func (s *MemoryStore) Source(r *http.Request) TrustedSessionSource {
	return cookieSource{store: s, request: r}
}

func SetCookie(w http.ResponseWriter, sessionID string, secure bool, expires time.Time) {
	http.SetCookie(w, &http.Cookie{Name: CookieName, Value: sessionID, Path: "/", Expires: expires, HttpOnly: true, Secure: secure, SameSite: http.SameSiteStrictMode})
}

func ClearCookie(w http.ResponseWriter, secure bool) {
	http.SetCookie(w, &http.Cookie{Name: CookieName, Value: "", Path: "/", MaxAge: -1, Expires: time.Unix(1, 0), HttpOnly: true, Secure: secure, SameSite: http.SameSiteStrictMode})
}

type cookieSource struct {
	store   *MemoryStore
	request *http.Request
}

func (s cookieSource) UserID(_ context.Context) (string, error) {
	cookie, err := s.request.Cookie(CookieName)
	if err != nil {
		return "", ErrSessionNotFound
	}
	return s.store.UserID(cookie.Value)
}
