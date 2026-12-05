package csrf

import (
	"net/http/httptest"
	"testing"
	"time"
)

func TestManagerIssuesAndConsumesToken(t *testing.T) {
	m, _ := NewManager(time.Minute)
	response := httptest.NewRecorder()
	token, err := m.Issue(response, false)
	if err != nil || token == "" {
		t.Fatal(err)
	}
	request := httptest.NewRequest("POST", "/login", nil)
	request.AddCookie(response.Result().Cookies()[0])
	if err := m.Validate(request, token); err != nil {
		t.Fatal(err)
	}
	if err := m.Validate(request, token); err != ErrInvalidToken {
		t.Fatalf("token replay: %v", err)
	}
}
