package auth

import (
	"bufio"
	"context"
	"crypto/subtle"
	"errors"
	"fmt"
	"os"
	"strings"
	"sync"
	"time"

	"golang.org/x/crypto/bcrypt"
	"mk-pos/internal/domain"
	"mk-pos/internal/service"
)

const (
	MaxPasswordBytes  = 72
	DefaultBcryptCost = 12
	maxAttempts       = 5
	attemptWindow     = time.Minute
	dummyHash         = "$2a$12$u3yaDiJrIaNbZN5bI5CvLe.2WcbzfcbYC16b.NoM7i/91SWYTI.5S"
)

var (
	ErrInvalidCredentials     = errors.New("invalid credentials")
	ErrPasswordTooLong        = errors.New("password exceeds bcrypt maximum length")
	ErrAuthDisabled           = errors.New("development authentication is disabled")
	ErrCredentialProvisioning = errors.New("credential provisioning failed")
	ErrLoginRateLimited       = errors.New("login attempts temporarily limited")
)

type attemptState struct {
	started time.Time
	count   int
}

type Service struct {
	identity    service.IdentityService
	enabled     bool
	credentials map[string]string
	dummyHash   []byte
	mu          sync.Mutex
	attempts    map[string]attemptState
	now         func() time.Time
}

func NewService(identity service.IdentityService, credentials map[string]string, enabled bool) (*Service, error) {
	if identity == nil {
		return nil, fmt.Errorf("%w: identity service", ErrCredentialProvisioning)
	}
	copied := make(map[string]string, len(credentials))
	for username, hash := range credentials {
		copied[username] = hash
	}
	if enabled && len(copied) == 0 {
		return nil, fmt.Errorf("%w: no credentials configured", ErrCredentialProvisioning)
	}
	return &Service{identity: identity, enabled: enabled, credentials: copied, dummyHash: []byte(dummyHash), attempts: make(map[string]attemptState), now: time.Now}, nil
}

func LoadCredentialFile(path string) (map[string]string, error) {
	file, err := os.Open(path)
	if err != nil {
		return nil, fmt.Errorf("%w: open credential file: %v", ErrCredentialProvisioning, err)
	}
	defer file.Close()
	result := make(map[string]string)
	scanner := bufio.NewScanner(file)
	line := 0
	for scanner.Scan() {
		line++
		text := strings.TrimSpace(scanner.Text())
		if text == "" || strings.HasPrefix(text, "#") {
			continue
		}
		username, hash, ok := strings.Cut(text, "=")
		if !ok || strings.TrimSpace(username) == "" || strings.TrimSpace(hash) == "" || strings.Contains(username, " ") {
			return nil, fmt.Errorf("%w: invalid line %d", ErrCredentialProvisioning, line)
		}
		if _, err := bcrypt.Cost([]byte(strings.TrimSpace(hash))); err != nil {
			return nil, fmt.Errorf("%w: invalid hash at line %d", ErrCredentialProvisioning, line)
		}
		username = strings.TrimSpace(username)
		if _, exists := result[username]; exists {
			return nil, fmt.Errorf("%w: duplicate username at line %d", ErrCredentialProvisioning, line)
		}
		result[username] = strings.TrimSpace(hash)
	}
	if err := scanner.Err(); err != nil {
		return nil, fmt.Errorf("%w: read credential file: %v", ErrCredentialProvisioning, err)
	}
	if len(result) == 0 {
		return nil, fmt.Errorf("%w: no credentials found", ErrCredentialProvisioning)
	}
	return result, nil
}

func ProvisionHash(password string, cost int) (string, error) {
	if len([]byte(password)) > MaxPasswordBytes {
		return "", ErrPasswordTooLong
	}
	if cost < bcrypt.MinCost || cost < 10 {
		return "", fmt.Errorf("%w: bcrypt cost must be at least 10", ErrCredentialProvisioning)
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(password), cost)
	if err != nil {
		return "", fmt.Errorf("%w: %v", ErrCredentialProvisioning, err)
	}
	return string(hash), nil
}

func (s *Service) Authenticate(ctx context.Context, username, password string) (domain.User, error) {
	if s == nil || !s.enabled {
		return domain.User{}, ErrAuthDisabled
	}
	if username == "" || len([]byte(password)) > MaxPasswordBytes || !s.allowAttempt(username) {
		return domain.User{}, ErrInvalidCredentials
	}
	hash, ok := s.credentials[username]
	if !ok {
		hash = string(s.dummyHash)
	}
	if bcrypt.CompareHashAndPassword([]byte(hash), []byte(password)) != nil || !ok {
		return domain.User{}, ErrInvalidCredentials
	}
	user, err := s.identity.GetUser(ctx, username)
	if err != nil || user.Status != domain.AccountStatusActive {
		return domain.User{}, ErrInvalidCredentials
	}
	return user, nil
}

func (s *Service) allowAttempt(username string) bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	now := s.now()
	state := s.attempts[username]
	if state.started.IsZero() || now.Sub(state.started) >= attemptWindow {
		state = attemptState{started: now}
	}
	if state.count >= maxAttempts {
		s.attempts[username] = state
		return false
	}
	state.count++
	s.attempts[username] = state
	return true
}

func constantTimeEqual(a, b string) bool {
	return subtle.ConstantTimeCompare([]byte(a), []byte(b)) == 1
}
