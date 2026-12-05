package auth

import (
	"context"
	"errors"
	"os"
	"testing"

	"golang.org/x/crypto/bcrypt"
	"mk-pos/internal/service/mock"
)

func TestAuthenticateValidAndInvalidCredentials(t *testing.T) {
	hash, err := ProvisionHash("correct horse battery staple", 10)
	if err != nil {
		t.Fatal(err)
	}
	service, err := NewService(mock.NewIdentityService(), map[string]string{"usr-cashier-mk2": hash}, true)
	if err != nil {
		t.Fatal(err)
	}
	user, err := service.Authenticate(context.Background(), "usr-cashier-mk2", "correct horse battery staple")
	if err != nil || user.ID != "usr-cashier-mk2" {
		t.Fatalf("valid auth = %+v, %v", user, err)
	}
	if _, err := service.Authenticate(context.Background(), "usr-cashier-mk2", "wrong"); !errors.Is(err, ErrInvalidCredentials) {
		t.Fatalf("invalid password error = %v", err)
	}
}

func TestAuthenticateRejectsUnknownEmptyOversizeMalformedAndInactiveCredentials(t *testing.T) {
	hash, _ := ProvisionHash("valid-password", 10)
	service, err := NewService(mock.NewIdentityService(), map[string]string{
		"usr-cashier-mk2": hash,
		"usr-inactive":    hash,
	}, true)
	if err != nil {
		t.Fatal(err)
	}
	cases := []struct{ name, username, password string }{
		{"unknown", "unknown", "valid-password"},
		{"empty username", "", "valid-password"},
		{"empty password", "usr-cashier-mk2", ""},
		{"oversize password", "usr-cashier-mk2", string(make([]byte, MaxPasswordBytes+1))},
		{"malformed hash", "broken", "valid-password"},
		{"inactive account", "usr-inactive", "valid-password"},
	}
	service.credentials["broken"] = "not-a-bcrypt-hash"
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			_, err := service.Authenticate(context.Background(), tc.username, tc.password)
			if !errors.Is(err, ErrInvalidCredentials) {
				t.Fatalf("error = %v", err)
			}
		})
	}
}

func TestAuthenticationDisabledFailsClosed(t *testing.T) {
	service, err := NewService(mock.NewIdentityService(), nil, false)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := service.Authenticate(context.Background(), "cashier", "password"); !errors.Is(err, ErrAuthDisabled) {
		t.Fatalf("error = %v", err)
	}
}

func TestProvisionHashRejectsOversizePasswordAndUsesConfiguredCost(t *testing.T) {
	if _, err := ProvisionHash(string(make([]byte, MaxPasswordBytes+1)), 10); !errors.Is(err, ErrPasswordTooLong) {
		t.Fatalf("error = %v", err)
	}
	hash, err := ProvisionHash("secret", 12)
	if err != nil {
		t.Fatal(err)
	}
	if cost, err := bcrypt.Cost([]byte(hash)); err != nil || cost != 12 {
		t.Fatalf("cost = %d, %v", cost, err)
	}
}

func TestLoadCredentialFileValidatesBcryptHashes(t *testing.T) {
	hash, err := ProvisionHash("valid-password", 10)
	if err != nil {
		t.Fatal(err)
	}
	path := t.TempDir() + "/credentials.txt"
	if err := os.WriteFile(path, []byte("# local only\nusr-cashier-mk2="+hash+"\n"), 0600); err != nil {
		t.Fatal(err)
	}
	credentials, err := LoadCredentialFile(path)
	if err != nil || credentials["usr-cashier-mk2"] != hash {
		t.Fatalf("credentials = %#v, err=%v", credentials, err)
	}
	badPath := t.TempDir() + "/bad.txt"
	if err := os.WriteFile(badPath, []byte("usr-cashier-mk2=plain-text\n"), 0600); err != nil {
		t.Fatal(err)
	}
	if _, err := LoadCredentialFile(badPath); !errors.Is(err, ErrCredentialProvisioning) {
		t.Fatalf("bad file error = %v", err)
	}
}
