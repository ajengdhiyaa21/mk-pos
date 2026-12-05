package csrf

import (
	"crypto/rand"
	"crypto/subtle"
	"encoding/base64"
	"errors"
	"net/http"
	"sync"
	"time"
)

const CookieName = "mkpos_csrf"

var ErrInvalidToken = errors.New("invalid csrf token")

type Manager struct {
	mu     sync.Mutex
	tokens map[string]time.Time
	ttl    time.Duration
	now    func() time.Time
}

func NewManager(ttl time.Duration) (*Manager, error) {
	if ttl <= 0 {
		return nil, errors.New("csrf ttl must be positive")
	}
	return &Manager{tokens: make(map[string]time.Time), ttl: ttl, now: time.Now}, nil
}

func (m *Manager) Issue(w http.ResponseWriter, secure bool) (string, error) {
	b := make([]byte, 32)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	token := base64.RawURLEncoding.EncodeToString(b)
	m.mu.Lock()
	m.tokens[token] = m.now().Add(m.ttl)
	m.mu.Unlock()
	http.SetCookie(w, &http.Cookie{Name: CookieName, Value: token, Path: "/", HttpOnly: false, Secure: secure, SameSite: http.SameSiteStrictMode, Expires: m.now().Add(m.ttl)})
	return token, nil
}

func (m *Manager) Validate(r *http.Request, token string) error {
	cookie, err := r.Cookie(CookieName)
	if err != nil || token == "" || subtle.ConstantTimeCompare([]byte(cookie.Value), []byte(token)) != 1 {
		return ErrInvalidToken
	}
	m.mu.Lock()
	expires, ok := m.tokens[token]
	if ok {
		delete(m.tokens, token)
	}
	m.mu.Unlock()
	if !ok || !m.now().Before(expires) {
		return ErrInvalidToken
	}
	return nil
}
