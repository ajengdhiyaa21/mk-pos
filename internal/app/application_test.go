package app

import (
	"errors"
	"testing"

	"mk-pos/internal/service/mock"
)

func TestNewApplicationBuildsSessionResolverFromDependencies(t *testing.T) {
	deps, err := NewDependencies(mock.NewIdentityService(), mock.NewMasterDataService())
	if err != nil {
		t.Fatal(err)
	}
	application, err := NewApplication(deps)
	if err != nil {
		t.Fatal(err)
	}
	if application == nil || application.IdentityResolver() == nil {
		t.Fatal("application did not initialize identity resolver")
	}
}

func TestNewApplicationRejectsNilDependencies(t *testing.T) {
	if _, err := NewApplication(nil); err == nil {
		t.Fatal("nil dependencies should fail")
	}
}

func TestNewApplicationRejectsTypedNilDependenciesFromStructLiteral(t *testing.T) {
	var identity *fakeIdentity
	var masterData *fakeMasterData
	validIdentity := &fakeIdentity{}
	validMasterData := &fakeMasterData{}
	cases := []Dependencies{
		{Identity: identity, MasterData: validMasterData},
		{Identity: validIdentity, MasterData: masterData},
	}
	for _, dependencies := range cases {
		application, err := NewApplication(&dependencies)
		if !errors.Is(err, ErrMissingDependency) || application != nil {
			t.Fatalf("expected typed-nil rejection, app=%v err=%v", application, err)
		}
	}
}

func TestApplicationSnapshotsDependencyBindings(t *testing.T) {
	identity := &fakeIdentity{}
	masterData := &fakeMasterData{}
	dependencies := &Dependencies{Identity: identity, MasterData: masterData}
	application, err := NewApplication(dependencies)
	if err != nil {
		t.Fatal(err)
	}
	dependencies.Identity = &fakeIdentity{}
	dependencies.MasterData = &fakeMasterData{}
	if application.IdentityService() != identity || application.MasterDataService() != masterData {
		t.Fatal("caller mutation changed application bindings")
	}
}
